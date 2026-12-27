import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import type { Point } from "./pdf/geometry.ts";

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * Moves a stamp whose place is stored as shares of the page width and height.
 * Works with a mouse, a finger, a pen, and the arrow keys.
 */
export function useStampPosition(center: Point, onMove: (center: Point) => void) {
  const drag = useRef<{ pointer: Point; center: Point; rect: DOMRect } | null>(null);
  const moveTo = (x: number, y: number) => onMove({ x: clamp(x), y: clamp(y) });
  const stop = () => { drag.current = null; };

  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      const page = event.currentTarget.closest("[data-page]");
      if (!page) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = { pointer: { x: event.clientX, y: event.clientY }, center, rect: page.getBoundingClientRect() };
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (!drag.current) return;
      const { pointer, center: start, rect } = drag.current;
      moveTo(start.x + (event.clientX - pointer.x) / rect.width, start.y + (event.clientY - pointer.y) / rect.height);
    },
    onPointerUp: stop,
    onPointerCancel: stop,
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      const moves: Record<string, Point> = {
        ArrowLeft: { x: -0.01, y: 0 }, ArrowRight: { x: 0.01, y: 0 },
        ArrowUp: { x: 0, y: -0.01 }, ArrowDown: { x: 0, y: 0.01 },
      };
      const move = moves[event.key];
      if (!move) return;
      event.preventDefault();
      moveTo(center.x + move.x, center.y + move.y);
    },
  };
}
