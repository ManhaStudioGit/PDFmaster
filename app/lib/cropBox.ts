import type { Box } from "./pdf/geometry.ts";

export type Edge = "left" | "right" | "top" | "bottom";

export const WHOLE: Box = { x: 0, y: 0, width: 1, height: 1 };
/** The frame never gets smaller than this share of the picture. */
const SMALLEST = 0.02;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function moveBox(box: Box, dx: number, dy: number): Box {
  return { ...box, x: clamp(box.x + dx, 0, 1 - box.width), y: clamp(box.y + dy, 0, 1 - box.height) };
}

/** Moves some edges of the frame. With a ratio, the opposite corner or edge stays where it is. */
export function resizeBox(box: Box, edges: Edge[], dx: number, dy: number, ratio?: number): Box {
  const has = (edge: Edge) => edges.includes(edge);
  let left = box.x;
  let right = box.x + box.width;
  let top = box.y;
  let bottom = box.y + box.height;
  if (has("left")) left = clamp(left + dx, 0, right - SMALLEST);
  if (has("right")) right = clamp(right + dx, left + SMALLEST, 1);
  if (has("top")) top = clamp(top + dy, 0, bottom - SMALLEST);
  if (has("bottom")) bottom = clamp(bottom + dy, top + SMALLEST, 1);
  if (!ratio) return { x: left, y: top, width: right - left, height: bottom - top };

  // The edge that was dragged decides the size, and the other side follows.
  const byHeight = !has("left") && !has("right");
  const roomX = has("left") ? right : 1 - left;
  const roomY = has("top") ? bottom : 1 - top;
  let width = byHeight ? (bottom - top) * ratio : right - left;
  width = Math.min(width, roomX, roomY * ratio);
  const height = width / ratio;
  return { x: has("left") ? right - width : left, y: has("top") ? bottom - height : top, width, height };
}

/** The largest frame of a shape in the middle of the picture. */
export function largestBox(ratio: number): Box {
  const width = Math.min(1, ratio);
  const height = width / ratio;
  return { x: (1 - width) / 2, y: (1 - height) / 2, width, height };
}
