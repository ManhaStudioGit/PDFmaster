import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { Point } from "./pdf/geometry.ts";

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * Position of a draggable stamp, as shares of the page width and height.
 * Works with a mouse, a finger, a pen, and the arrow keys.
 */
export function useStampPosition(initial: Point) {
  const [center, setCenter] = useState(initial);
  const drag = useRef<{ pointer: Point; center: Point; rect: DOMRect } | null>(null);

  const handlers = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      const page = event.currentTarget.closest("[data-page]");
      if (!page) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = {
        pointer: { x: event.clientX, y: event.clientY }, center, rect: page.getBoundingClientRect(),
      };
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (!drag.current) return;
      const { pointer, center: start, rect } = drag.current;
      setCenter({
        x: clamp(start.x + (event.clientX - pointer.x) / rect.width),
        y: clamp(start.y + (event.clientY - pointer.y) / rect.height),
      });
    },
    onPointerUp: () => { drag.current = null; },
    onPointerCancel: () => { drag.current = null; },
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      const moves: Record<string, Point> = {
        ArrowLeft: { x: -0.01, y: 0 }, ArrowRight: { x: 0.01, y: 0 },
        ArrowUp: { x: 0, y: -0.01 }, ArrowDown: { x: 0, y: 0.01 },
      };
      const move = moves[event.key];
      if (!move) return;
      event.preventDefault();
      setCenter((current) => ({ x: clamp(current.x + move.x), y: clamp(current.y + move.y) }));
    },
  };

  return { center, setCenter, handlers };
}
