import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import type { Corners } from "../../lib/scan/paper.ts";

const NAMES = ["Top left corner", "Top right corner", "Bottom right corner", "Bottom left corner"];
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const inside = (value: number) => Math.min(1, Math.max(0, value));

type CornerFrameProps = { corners: Corners; onChange: (corners: Corners) => void; onDone: (corners: Corners) => void };

function Corner({ index, corners, onChange, onDone }: CornerFrameProps & { index: number }) {
  const drag = useRef<{ x: number; y: number; area: DOMRect; latest: Corners | null } | null>(null);
  const { x, y } = corners[index];
  const at = (point: { x: number; y: number }) => corners.map((corner, other) => (other === index ? { x: inside(point.x), y: inside(point.y) } : corner)) as Corners;

  const press = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const area = event.currentTarget.parentElement!.getBoundingClientRect();
    // Holding the edge of a handle must not make it jump.
    drag.current = { x: event.clientX - x * area.width, y: event.clientY - y * area.height, area, latest: null };
  };
  const move = (event: PointerEvent<HTMLElement>) => {
    const current = drag.current;
    if (!current) return;
    current.latest = at({ x: (event.clientX - current.x) / current.area.width, y: (event.clientY - current.y) / current.area.height });
    onChange(current.latest);
  };
  const release = () => {
    if (drag.current?.latest) onDone(drag.current.latest);
    drag.current = null;
  };
  const step = (event: KeyboardEvent) => {
    const arrow = ARROWS[event.key];
    if (!arrow) return;
    event.preventDefault();
    const by = event.shiftKey ? 0.03 : 0.003;
    onDone(at({ x: x + arrow[0] * by, y: y + arrow[1] * by }));
  };
  return (
    <button
      type="button" aria-label={NAMES[index]} title="Drag, or use the arrow keys" onPointerDown={press} onPointerMove={move} onPointerUp={release} onPointerCancel={release} onKeyDown={step}
      className="absolute grid size-11 -translate-x-1/2 -translate-y-1/2 cursor-move touch-none place-items-center rounded-full" style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
    >
      <span aria-hidden className="size-6 rounded-full border-3 border-white bg-[#117d81] shadow-card" />
    </button>
  );
}

/** Four corners to put on the corners of a sheet of paper in a photo. */
export default function CornerFrame(props: CornerFrameProps) {
  const points = props.corners.map(({ x, y }) => `${x},${y}`).join(" ");
  return (
    <div role="group" aria-label="Corners of the paper" className="absolute inset-0">
      <svg aria-hidden viewBox="0 0 1 1" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
        <path d={`M0,0H1V1H0Z M${points.replaceAll(" ", " L")}Z`} fillRule="evenodd" fill="rgb(18 18 31 / 0.55)" />
        <polygon points={points} fill="none" stroke="#117d81" strokeWidth="3" vectorEffect="non-scaling-stroke" />
      </svg>
      {NAMES.map((name, index) => <Corner key={name} index={index} {...props} />)}
    </div>
  );
}
