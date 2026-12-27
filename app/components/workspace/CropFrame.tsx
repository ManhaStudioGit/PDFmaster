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

/** A frame to drag over a page or picture. Put it in a positioned box of the same size. */
export default function CropFrame({ box, onChange, ratio, onDone, label = "What stays" }: CropFrameProps) {
  const area = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; box: Box; edges: Edge[] | null } | null>(null);
  const latest = useRef(box);
  const change = (start: Box, edges: Edge[] | null, dx: number, dy: number) => {
    latest.current = edges ? resizeBox(start, edges, dx, dy, ratio) : moveBox(start, dx, dy);
    onChange(latest.current);
  };

  const grips = (edges: Edge[] | null) => ({
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.button !== 0) return;
      event.stopPropagation();
      event.currentTarget.setPointerCapture(event.pointerId);
      latest.current = box;
      drag.current = { x: event.clientX, y: event.clientY, box, edges };
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (!drag.current) return;
      const { x, y, box: start } = drag.current;
      const { width, height } = area.current!.getBoundingClientRect();
      change(start, edges, (event.clientX - x) / width, (event.clientY - y) / height);
    },
    onPointerUp: () => {
      if (drag.current) onDone?.(latest.current);
      drag.current = null;
    },
    onPointerCancel: () => { drag.current = null; },
    onKeyDown: (event: KeyboardEvent) => {
      const arrow = ARROWS[event.key];
      if (!arrow) return;
      event.preventDefault();
      event.stopPropagation();
      const step = event.shiftKey ? 0.05 : 0.005;
      change(box, edges, arrow[0] * step, arrow[1] * step);
      onDone?.(latest.current);
    },
  });

  const percent = (value: number) => `${value * 100}%`;
  return (
    <div ref={area} role="group" aria-label={label} className="absolute inset-0 overflow-visible">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute shadow-[0_0_0_9999px_rgb(18_18_31/0.55)]"
          style={{ left: percent(box.x), top: percent(box.y), width: percent(box.width), height: percent(box.height) }}
        />
      </div>
      <div
        className="absolute outline-2 outline-[#117d81]"
        style={{ left: percent(box.x), top: percent(box.y), width: percent(box.width), height: percent(box.height) }}
      >
        <button type="button" aria-label="Move the frame" title="Drag, or use the arrow keys" className="absolute inset-0 size-full cursor-move touch-none" {...grips(null)} />
        {HANDLES.map(({ edges, name, className, cursor }) => (
          <button
            key={name} type="button" aria-label={name} title="Drag, or use the arrow keys" {...grips(edges)} style={{ cursor }}
            className={`absolute grid size-8 -translate-x-1/2 -translate-y-1/2 touch-none place-items-center rounded-full ${className} ${edges.length === 1 ? "max-sm:hidden" : ""}`}
          >
            <span aria-hidden className="size-4 rounded-[5px] border-2 border-white bg-[#117d81] shadow-card" />
          </button>
        ))}
      </div>
    </div>
  );
}
