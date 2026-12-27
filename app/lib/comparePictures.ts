import type { PDFDocumentProxy } from "pdfjs-dist";
import type { Box } from "./pdf/geometry.ts";
import { renderPage } from "./pdfjs";

/** One square of the grid that marks a difference, in pixels at the scale below. */
const SQUARE = 8;
const SCALE = 1;

/** Where two pages look different, as shares of the page. */
export async function differentAreas(before: PDFDocumentProxy, after: PDFDocumentProxy, number: number): Promise<Box[]> {
  const [a, b] = await Promise.all([before, after].map(async (pdf) => {
    const { canvas } = await renderPage(pdf, number, SCALE);
    return canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
  }));
  const width = Math.min(a.width, b.width);
  const height = Math.min(a.height, b.height);
  const columns = Math.ceil(width / SQUARE);
  const rows = Math.ceil(height / SQUARE);
  const changed = new Uint8Array(columns * rows);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [i, j] = [(y * a.width + x) * 4, (y * b.width + x) * 4];
      // Edges of letters differ a little from one drawing to the next, which means nothing.
      if (Math.abs(a.data[i] - b.data[j]) + Math.abs(a.data[i + 1] - b.data[j + 1]) + Math.abs(a.data[i + 2] - b.data[j + 2]) > 120) {
        changed[Math.floor(y / SQUARE) * columns + Math.floor(x / SQUARE)] = 1;
      }
    }
  }
  return joinSquares(changed, columns, rows).map((box) => ({
    x: (box.x * SQUARE) / width, y: (box.y * SQUARE) / height, width: (box.width * SQUARE) / width, height: (box.height * SQUARE) / height,
  }));
}

/** Frames around squares that touch each other, or nearly do. */
export function joinSquares(changed: Uint8Array, columns: number, rows: number): Box[] {
  const seen = new Uint8Array(changed.length);
  const boxes: Box[] = [];
  for (let start = 0; start < changed.length; start++) {
    if (!changed[start] || seen[start]) continue;
    seen[start] = 1;
    const queue = [start];
    let [left, right, top, bottom] = [columns, -1, rows, -1];
    while (queue.length) {
      const at = queue.pop()!;
      const [x, y] = [at % columns, Math.floor(at / columns)];
      [left, right, top, bottom] = [Math.min(left, x), Math.max(right, x), Math.min(top, y), Math.max(bottom, y)];
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const [nx, ny] = [x + dx, y + dy];
          const next = ny * columns + nx;
          if (nx < 0 || ny < 0 || nx >= columns || ny >= rows || !changed[next] || seen[next]) continue;
          seen[next] = 1;
          queue.push(next);
        }
      }
    }
    boxes.push({ x: left, y: top, width: right - left + 1, height: bottom - top + 1 });
  }
  return boxes;
}
