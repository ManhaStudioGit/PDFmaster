import { encodePicture, newCanvas } from "../images/picture.ts";
import { lineWidth, pixelsFor, type Placement } from "./paper.ts";
import { withDensity } from "./density.ts";
import { PAINT, inkOf, tracePaths, type Shapes } from "./shapes.ts";

type Painted = { paint: number; look: number; path: Path2D };

/** Paths are made once for each view, because zooming paints them again and again. */
const ready = new WeakMap<Shapes, Painted[]>();
function pathsOf(shapes: Shapes) {
  const known = ready.get(shapes);
  if (known) return known;
  const painted: Painted[] = [];
  tracePaths(shapes, (paint, look) => {
    const path = new Path2D();
    painted.push({ paint, look, path });
    return {
      // A dot is a line without length, which its round ends make visible.
      move: paint === PAINT.dot ? (x, y) => { path.moveTo(x, y); path.lineTo(x, y); } : (x, y) => path.moveTo(x, y),
      line: (x, y) => path.lineTo(x, y),
      curve: (a, b, c, d, x, y) => path.bezierCurveTo(a, b, c, d, x, y),
      close: () => path.closePath(),
    };
  });
  ready.set(shapes, painted);
  return painted;
}

/** Paints the sheet of paper with the drawing. `zoom` is pixels for each millimeter, and `left` and `top` are where the paper starts. */
export function paintSheet(context: CanvasRenderingContext2D, shapes: Shapes, place: Placement, { blackOnly, zoom, left = 0, top = 0 }: { blackOnly: boolean; zoom: number; left?: number; top?: number }) {
  context.save();
  context.fillStyle = "#fff";
  context.fillRect(left, top, place.width * zoom, place.height * zoom);
  context.beginPath();
  context.rect(left, top, place.width * zoom, place.height * zoom);
  context.clip();
  const scale = place.scale * zoom;
  context.transform(scale, 0, 0, -scale, left + place.x * zoom, top + place.y * zoom);
  if (shapes.clip) {
    const { left: from, right, bottom, top: to } = shapes.clip;
    context.beginPath();
    context.rect(from, bottom, right - from, to - bottom);
    context.clip();
  }
  context.lineCap = "round";
  context.lineJoin = "round";
  for (const { paint, look, path } of pathsOf(shapes)) {
    const style = shapes.looks[look];
    const ink = inkOf(style, paint, blackOnly).map((value) => Math.round(value * 255)).join(" ");
    context.globalAlpha = paint === PAINT.cover ? 1 : style.opacity;
    if (paint === PAINT.stroke || paint === PAINT.dot) {
      context.strokeStyle = `rgb(${ink})`;
      // Lines thinner than a pixel turn to a faint gray.
      context.lineWidth = Math.max(1, lineWidth(style.millimeters, place) * zoom) / scale;
      context.stroke(path);
      continue;
    }
    context.fillStyle = `rgb(${ink})`;
    context.fill(path);
    if (paint === PAINT.mesh) {
      context.strokeStyle = context.fillStyle;
      context.lineWidth = 0.7 / scale;
      context.stroke(path);
    }
  }
  context.restore();
}

/** The whole sheet as a JPG. */
export async function sheetToJpg(shapes: Shapes, place: Placement, dpi: number, blackOnly: boolean) {
  const size = pixelsFor(place, dpi);
  const { canvas, context } = newCanvas(size.width, size.height);
  paintSheet(context, shapes, place, { blackOnly, zoom: dpi / 25.4 });
  const picture = await encodePicture(canvas, "image/jpeg", 0.92);
  // Gives the memory back at once, which phones need before the next sheet.
  canvas.width = canvas.height = 0;
  return new Blob([withDensity(new Uint8Array(await picture.arrayBuffer()), dpi)], { type: "image/jpeg" });
}
