import { GripVertical } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { framesOf, listen } from "../../lib/media/engine";
import { clock } from "../../lib/media/formats.ts";

export type Part = { start: number; end: number };
const FRAMES = 12;
const BARS = 120;
/** The shortest part, in seconds. */
export const SHORTEST = 0.1;

type TimelineProps = {
  file: File;
  duration: number;
  hasVideo: boolean;
  hasSound: boolean;
  part: Part;
  onChange: (part: Part) => void;
  /** Where the player is, in seconds. */
  time: number;
  onSeek: (time: number) => void;
};

function Handle({ side, part, duration, onChange, onSeek }: Pick<TimelineProps, "part" | "duration" | "onChange" | "onSeek"> & { side: "start" | "end" }) {
  const drag = useRef<{ x: number; width: number; from: number } | null>(null);
  const [min, max] = side === "start" ? [0, part.end - SHORTEST] : [part.start + SHORTEST, duration];
  const set = (time: number) => {
    const next = Math.min(max, Math.max(min, time));
    onChange({ ...part, [side]: next });
    onSeek(next);
  };
  const press = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, width: event.currentTarget.parentElement!.getBoundingClientRect().width, from: part[side] };
  };
  const move = (event: PointerEvent) => {
    if (drag.current) set(drag.current.from + ((event.clientX - drag.current.x) / drag.current.width) * duration);
  };
  const release = () => { drag.current = null; };
  const step = (event: KeyboardEvent) => {
    const by = { ArrowLeft: -0.1, ArrowDown: -0.1, ArrowRight: 0.1, ArrowUp: 0.1, PageDown: -1, PageUp: 1 }[event.key];
    if (!by) return;
    event.preventDefault();
    set(part[side] + by * (event.shiftKey ? 10 : 1));
  };
  return (
    <div
      role="slider" tabIndex={0} aria-label={side === "start" ? "Start of the part" : "End of the part"} aria-valuemin={0} aria-valuemax={duration} aria-valuenow={part[side]}
      aria-valuetext={clock(part[side], true)} onPointerDown={press} onPointerMove={move} onPointerUp={release} onPointerCancel={release} onKeyDown={step}
      // The invisible edge makes the handle easier to grab.
      className={`absolute -top-1.5 grid h-[76px] w-5 cursor-ew-resize touch-none place-items-center rounded-md bg-brand text-on-brand before:absolute before:-inset-x-3 before:inset-y-0 ${side === "start" ? "-translate-x-full" : ""}`}
      style={{ left: `${(part[side] / duration) * 100}%` }}
    >
      <GripVertical aria-hidden className="size-4" />
    </div>
  );
}

/** Shows a whole video or recording, with two handles around the part that stays. */
export default function Timeline({ file, duration, hasVideo, hasSound, part, onChange, time, onSeek }: TimelineProps) {
  const [frames, setFrames] = useState<Record<number, string>>({});
  const [peaks, setPeaks] = useState<number[]>([]);
  useEffect(() => {
    const work = new AbortController();
    const failed = (error: unknown) => { if (!work.signal.aborted) console.error(error); };
    if (hasVideo) framesOf(file, FRAMES, 96, (index, url) => setFrames((prev) => ({ ...prev, [index]: url })), work.signal).catch(failed);
    if (hasSound) listen(file, BARS, work.signal).then((heard) => { if (heard && !work.signal.aborted) setPeaks(heard.peaks); }).catch(failed);
    return () => work.abort();
  }, [file, hasVideo, hasSound]);

  const [from, to] = [(part.start / duration) * 100, (part.end / duration) * 100];
  const seek = (event: PointerEvent<HTMLElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    onSeek(Math.min(duration, Math.max(0, ((event.clientX - left) / width) * duration)));
  };
  const bars = Array.from({ length: BARS }, (_, index) => peaks[index] ?? 0);
  return (
    <div role="group" aria-label="Part to keep" className="w-full rounded-2xl bg-surface px-7 pb-4 pt-3 shadow-card">
      <div aria-hidden className="mb-2.5 flex justify-between text-sm tabular-nums text-muted">
        {[0, 0.25, 0.5, 0.75, 1].map((share) => <span key={share}>{clock(duration * share)}</span>)}
      </div>
      <div className="relative" onPointerDown={seek}>
        {hasVideo && (
          <div aria-hidden className="flex h-16 overflow-hidden rounded-md bg-canvas">
            {/* eslint-disable-next-line @next/next/no-img-element -- drawn from the person's own file */}
            {Array.from({ length: FRAMES }, (_, index) => <span key={index} className="h-full min-w-0 flex-1">{frames[index] && <img src={frames[index]} alt="" draggable={false} className="size-full object-cover" />}</span>)}
          </div>
        )}
        {hasSound && (
          <svg aria-hidden viewBox={`0 0 ${BARS * 4} 60`} preserveAspectRatio="none" className={hasVideo ? "mt-2.5 h-12 w-full" : "h-16 w-full"}>
            {bars.map((peak, index) => {
              const share = ((index + 0.5) / BARS) * 100;
              const height = Math.max(2, peak * 56);
              return <rect key={index} x={index * 4 + 0.7} y={30 - height / 2} width="2.6" height={height} rx="1" className={share >= from && share <= to ? "fill-accent" : "fill-control opacity-50"} />;
            })}
          </svg>
        )}
        {hasVideo && (
          <>
            <span aria-hidden className="pointer-events-none absolute left-0 top-0 h-16 rounded-l-md bg-[#12121f]/60" style={{ width: `${from}%` }} />
            <span aria-hidden className="pointer-events-none absolute right-0 top-0 h-16 rounded-r-md bg-[#12121f]/60" style={{ width: `${100 - to}%` }} />
          </>
        )}
        <span aria-hidden className="pointer-events-none absolute top-0 h-16 border-y-3 border-brand" style={{ left: `${from}%`, width: `${to - from}%` }} />
        <span aria-hidden className="pointer-events-none absolute -inset-y-1.5 w-0.5 -translate-x-1/2 bg-ink" style={{ left: `${Math.min(100, (time / duration) * 100)}%` }} />
        <Handle side="start" {...{ part, duration, onChange, onSeek }} />
        <Handle side="end" {...{ part, duration, onChange, onSeek }} />
      </div>
    </div>
  );
}
