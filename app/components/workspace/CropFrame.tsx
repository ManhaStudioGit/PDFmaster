import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import type { Box } from "../../lib/pdf/geometry.ts";
import { moveBox, resizeBox, type Edge } from "../../lib/cropBox.ts";

const HANDLES: { edges: Edge[]; name: string; className: string; cursor: string }[] = [
  { edges: ["top", "left"], name: "Top left corner", className: "left-0 top-0", cursor: "nwse-resize" },
  { edges: ["top"], name: "Top edge", className: "left-1/2 top-0", cursor: "ns-resize" },
  { edges: ["top", "right"], name: "Top right corner", className: "left-full top-0", cursor: "nesw-resize" },
  { edges: ["right"], name: "Right edge", className: "left-full top-1/2", cursor: "ew-resize" },
  { edges: ["bottom", "right"], name: "Bottom right corner", className: "left-full top-full", cursor: "nwse-resize" },
  { edges: ["bottom"], name: "Bottom edge", className: "left-1/2 top-full", cursor: "ns-resize" },
  { edges: ["bottom", "left"], name: "Bottom left corner", className: "left-0 top-full", cursor: "nesw-resize" },
  { edges: ["left"], name: "Left edge", className: "left-0 top-1/2", cursor: "ew-resize" },
];
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

type CropFrameProps = {
  /** What stays, as shares of the width and height of the picture below it. */
  box: Box;
  onChange: (box: Box) => void;
  /** Keeps this shape: width divided by height, both as shares. */
  ratio?: number;
  /** Called with the final frame when a drag or a key press ends. */
  onDone?: (box: Box) => void;
  label?: string;
};

type GripProps = Pick<CropFrameProps, "box" | "onChange" | "ratio" | "onDone"> & {
  /** What this part moves. Without edges it moves the whole frame. */
  edges?: Edge[];
  label: string;
  className: string;
  cursor: string;
  children?: React.ReactNode;
};

/** A part of the frame that can be dragged, or moved with the arrow keys. */
function Grip({ box, onChange, ratio, onDone, edges, label, className, cursor, children }: GripProps) {
  const drag = useRef<{ x: number; y: number; area: DOMRect; start: Box; latest: Box } | null>(null);
  const moved = (start: Box, dx: number, dy: number) => (edges ? resizeBox(start, edges, dx, dy, ratio) : moveBox(start, dx, dy));

  const press = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    const area = event.currentTarget.closest("[data-crop-area]")!.getBoundingClientRect();
    drag.current = { x: event.clientX, y: event.clientY, area, start: box, latest: box };
  };
  const move = (event: PointerEvent<HTMLElement>) => {
    if (!drag.current) return;
    const { x, y, area, start } = drag.current;
    drag.current.latest = moved(start, (event.clientX - x) / area.width, (event.clientY - y) / area.height);
    onChange(drag.current.latest);
  };
  const release = () => {
    if (drag.current && drag.current.latest !== drag.current.start) onDone?.(drag.current.latest);
    drag.current = null;
  };
  const cancel = () => {
    if (drag.current) onChange(drag.current.start);
    drag.current = null;
  };
  const step = (event: KeyboardEvent) => {
    const arrow = ARROWS[event.key];
    if (!arrow) return;
    event.preventDefault();
    event.stopPropagation();
    const by = event.shiftKey ? 0.05 : 0.005;
    const next = moved(box, arrow[0] * by, arrow[1] * by);
    onChange(next);
    onDone?.(next);
  };
  return (
    <button
      type="button" aria-label={label} title="Drag, or use the arrow keys" style={{ cursor }} className={`absolute touch-none ${className}`}
      onPointerDown={press} onPointerMove={move} onPointerUp={release} onPointerCancel={cancel} onKeyDown={step}
    >
      {children}
    </button>
  );
}

/** A frame to drag over a page or picture. Put it in a positioned box of the same size. */
export default function CropFrame({ label = "What stays", ...frame }: CropFrameProps) {
  const { x, y, width, height } = frame.box;
  const place = { left: `${x * 100}%`, top: `${y * 100}%`, width: `${width * 100}%`, height: `${height * 100}%` };
  return (
    <div data-crop-area role="group" aria-label={label} className="absolute inset-0 overflow-visible">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute shadow-[0_0_0_9999px_rgb(18_18_31/0.55)]" style={place} />
      </div>
      <div className="absolute outline-2 outline-[#117d81]" style={place}>
        <Grip {...frame} label="Move the frame" cursor="move" className="inset-0 size-full" />
        {HANDLES.map(({ edges, name, className, cursor }) => (
          <Grip
            key={name} {...frame} edges={edges} label={name} cursor={cursor}
            className={`grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full ${className} ${edges.length === 1 ? "max-sm:hidden" : ""}`}
          >
            <span aria-hidden className="size-4 rounded-[5px] border-2 border-white bg-[#117d81] shadow-card" />
          </Grip>
        ))}
      </div>
    </div>
  );
}
