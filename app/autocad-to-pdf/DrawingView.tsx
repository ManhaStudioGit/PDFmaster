import { LoaderCircle, Maximize, Minus, Plus } from "lucide-react";
import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { IconButton } from "../components/ui/Button";
import { paintSheet } from "../lib/cad/paint.ts";
import type { Placement } from "../lib/cad/paper.ts";
import type { Shapes } from "../lib/cad/shapes.ts";
import { useSize } from "../lib/useSize";

/** `zoom` 1 shows the whole sheet. `x` and `y` move it, in screen pixels from the middle. */
type View = { zoom: number; x: number; y: number };
type Point = { x: number; y: number };

const WHOLE: View = { zoom: 1, x: 0, y: 0 };
const MOST = 64;
const EDGE = 16;
/** Painting that takes longer than this waits until the hand is still. */
const QUICK = 16;
const CALM = 140;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Zooms so that the spot under the pointer stays where it is. `spot` is measured from the middle. */
function zoomAt(view: View, by: number, spot: Point): View {
  const zoom = clamp(view.zoom * by, 1, MOST);
  const share = zoom / view.zoom;
  return zoom === 1 ? WHOLE : { zoom, x: spot.x - (spot.x - view.x) * share, y: spot.y - (spot.y - view.y) * share };
}

/** The sheet as it will be saved. Zoom with the wheel, two fingers or the buttons, and drag to move. */
export default function DrawingView({ shapes, place, blackOnly, loading, label }: { shapes: Shapes; place: Placement; blackOnly: boolean; loading: boolean; label: string }) {
  const [measure, stage] = useSize<HTMLDivElement>();
  const [view, setView] = useState(WHOLE);
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const painted = useRef({ view: WHOLE, took: 0 });
  const fingers = useRef(new Map<number, Point>());

  const fit = Math.max(0.01, Math.min((stage.width - EDGE * 2) / place.width, (stage.height - EDGE * 2) / place.height));
  /** At least a part of the sheet stays in view. */
  const keepNear = useCallback((next: View): View => {
    const reach = (size: number, room: number) => Math.max(0, (size * fit * next.zoom + room) / 2 - 60);
    const across = reach(place.width, stage.width);
    const down = reach(place.height, stage.height);
    return { zoom: next.zoom, x: clamp(next.x, -across, across), y: clamp(next.y, -down, down) };
  }, [fit, place.width, place.height, stage.width, stage.height]);

  const paint = useEffectEvent(() => {
    const element = canvas.current;
    if (!element || stage.width === 0) return;
    const started = performance.now();
    const density = Math.min(3, window.devicePixelRatio || 1);
    const width = Math.round(stage.width * density);
    const height = Math.round(stage.height * density);
    if (element.width !== width || element.height !== height) {
      element.width = width;
      element.height = height;
    }
    const context = element.getContext("2d")!;
    context.clearRect(0, 0, width, height);
    const zoom = fit * view.zoom;
    paintSheet(context, shapes, place, {
      blackOnly, zoom: zoom * density,
      left: ((stage.width - place.width * zoom) / 2 + view.x) * density, top: ((stage.height - place.height * zoom) / 2 + view.y) * density,
    });
    element.style.transform = "";
    painted.current = { view, took: performance.now() - started };
  });

  // Anything new is painted at once.
  useLayoutEffect(() => paint(), [shapes, place, blackOnly, stage.width, stage.height]);

  // While moving, a slow drawing is only shifted and stretched, then painted sharply.
  useEffect(() => {
    const { view: old, took } = painted.current;
    if (old === view) return;
    if (canvas.current) {
      const share = view.zoom / old.zoom;
      canvas.current.style.transform = `translate(${view.x - old.x * share}px, ${view.y - old.y * share}px) scale(${share})`;
    }
    if (took < QUICK) {
      const frame = requestAnimationFrame(() => paint());
      return () => cancelAnimationFrame(frame);
    }
    const timer = setTimeout(() => paint(), CALM);
    return () => clearTimeout(timer);
  }, [view]);

  const change = (make: (view: View) => View) => setView((now) => keepNear(make(now)));
  const spotOf = ({ clientX, clientY }: { clientX: number; clientY: number }): Point => {
    const { left, top, width, height } = box.current!.getBoundingClientRect();
    return { x: clientX - left - width / 2, y: clientY - top - height / 2 };
  };

  const onWheel = useEffectEvent((event: WheelEvent) => {
    event.preventDefault();
    const spot = spotOf(event);
    const lines = event.deltaMode === 1 ? 16 : 1;
    change((now) => zoomAt(now, Math.exp(-clamp(event.deltaY * lines, -240, 240) * (event.ctrlKey ? 0.01 : 0.002)), spot));
  });
  useEffect(() => {
    const element = box.current!;
    const listen = (event: WheelEvent) => onWheel(event);
    // React's own listener can't stop the page from scrolling.
    element.addEventListener("wheel", listen, { passive: false });
    return () => element.removeEventListener("wheel", listen);
  }, []);

  const onPointerMove = (event: React.PointerEvent) => {
    const before = fingers.current.get(event.pointerId);
    if (!before) return;
    const spot = spotOf(event);
    const other = [...fingers.current].find(([id]) => id !== event.pointerId)?.[1];
    fingers.current.set(event.pointerId, spot);
    if (!other) return change((now) => ({ ...now, x: now.x + spot.x - before.x, y: now.y + spot.y - before.y }));
    const apart = (a: Point, b: Point) => Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
    const middle = { x: (spot.x + other.x) / 2, y: (spot.y + other.y) / 2 };
    const moved = { x: (spot.x - before.x) / 2, y: (spot.y - before.y) / 2 };
    change((now) => zoomAt({ ...now, x: now.x + moved.x, y: now.y + moved.y }, apart(spot, other) / apart(before, other), middle));
  };
  const letGo = (event: React.PointerEvent) => fingers.current.delete(event.pointerId);

  const middle = { x: 0, y: 0 };
  const onKeyDown = (event: React.KeyboardEvent) => {
    const step = 60;
    const keys: Record<string, (now: View) => View> = {
      "+": (now) => zoomAt(now, 1.5, middle), "=": (now) => zoomAt(now, 1.5, middle), "-": (now) => zoomAt(now, 1 / 1.5, middle), "0": () => WHOLE,
      ArrowLeft: (now) => ({ ...now, x: now.x + step }), ArrowRight: (now) => ({ ...now, x: now.x - step }),
      ArrowUp: (now) => ({ ...now, y: now.y + step }), ArrowDown: (now) => ({ ...now, y: now.y - step }),
    };
    const make = event.ctrlKey || event.metaKey || event.altKey ? undefined : keys[event.key];
    if (!make) return;
    event.preventDefault();
    change(make);
  };

  const attach = useCallback((element: HTMLDivElement | null) => {
    box.current = element;
    return measure(element);
  }, [measure]);

  return (
    <div className="relative min-h-0 flex-1 max-md:h-[62dvh] max-md:flex-none">
      <div
        ref={attach} role="group" tabIndex={0} aria-label={`${label}. Use plus and minus to zoom, and the arrow keys to move.`}
        className="absolute inset-x-0 bottom-20 top-0 cursor-grab touch-none overflow-hidden active:cursor-grabbing"
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          fingers.current.set(event.pointerId, spotOf(event));
        }}
        onPointerMove={onPointerMove} onPointerUp={letGo} onPointerCancel={letGo} onKeyDown={onKeyDown}
        onDoubleClick={(event) => { const spot = spotOf(event); change((now) => zoomAt(now, 2, spot)); }}
      >
        <canvas ref={canvas} role="img" aria-label={label} className="pointer-events-none absolute inset-0 size-full" />
      </div>
      <div role="group" aria-label="Zoom" className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center rounded-xl border border-line bg-surface shadow-card">
        <IconButton label="Zoom out" icon={Minus} disabled={view.zoom <= 1} onClick={() => change((now) => zoomAt(now, 1 / 1.5, middle))} />
        <span role="status" className="w-16 text-center text-sm font-semibold"><span className="sr-only">Zoom </span>{view.zoom === 1 ? "Fit" : `${Math.round(view.zoom * 100)}%`}</span>
        <IconButton label="Zoom in" icon={Plus} disabled={view.zoom >= MOST} onClick={() => change((now) => zoomAt(now, 1.5, middle))} />
        <span aria-hidden className="h-6 w-px bg-line" />
        <IconButton label="Show the whole sheet" icon={Maximize} onClick={() => setView(WHOLE)} />
      </div>
      {loading && (
        <p role="status" className="pointer-events-none absolute left-1/2 top-5 flex -translate-x-1/2 items-center gap-2 rounded-lg bg-tip px-3 py-1.5 font-semibold text-on-tip">
          <LoaderCircle aria-hidden className="size-4 animate-spin" />Drawing it
        </p>
      )}
    </div>
  );
}
