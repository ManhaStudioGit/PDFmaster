import type { useStampPosition } from "../../lib/useStampPosition";
import { fontFor } from "../../lib/browser";
import type { Point } from "../../lib/pdf/geometry.ts";
import { WATERMARK_COLOR } from "../../lib/pdf/stamps.ts";
import { LINE_HEIGHT } from "../../lib/pdf/text.ts";

type StampProps = {
  text: string;
  /** What it is, read aloud. */
  name: string;
  /** Middle of the stamp, as shares of the page. */
  center: Point;
  /** Letter height in pixels on screen. */
  size: number;
  bold?: boolean;
  /** Clockwise, in degrees. */
  angle?: number;
  opacity?: number;
  /** Leave out on pages that only show the stamp. */
  handlers?: ReturnType<typeof useStampPosition>;
  /** Only one of the many copies is a stop for the Tab key. */
  tabStop?: boolean;
};

/** Words that sit in the same place on every page. Dragging one copy moves them all. */
export default function Stamp({ text, name, center, size, bold = false, angle = 0, opacity = 1, handlers, tabStop = false }: StampProps) {
  const place = {
    left: `${center.x * 100}%`, top: `${center.y * 100}%`,
    transform: `translate(-50%, -50%) rotate(${angle}deg)`,
    font: fontFor(size, bold), lineHeight: LINE_HEIGHT, color: WATERMARK_COLOR,
  };
  // Small pages are buttons with names of their own, so there the words are only decoration.
  if (!handlers) return <span aria-hidden data-text={text} className="absolute whitespace-pre before:content-[attr(data-text)]" style={{ ...place, opacity }} />;
  return (
    <div
      {...handlers} role="button" tabIndex={tabStop ? 0 : -1} aria-label={`${name} ${text}. Drag it, or use the arrow keys, to move it.`}
      // The invisible edge makes small letters easier to grab.
      className="absolute cursor-grab touch-none outline-1 outline-offset-4 outline-dashed outline-[#0f5f62] before:absolute before:-inset-3 active:cursor-grabbing"
      style={place}
    >
      <span className="block whitespace-pre" style={{ opacity }}>{text}</span>
    </div>
  );
}
