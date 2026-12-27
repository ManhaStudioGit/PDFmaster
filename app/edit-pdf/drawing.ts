import { fillTextLines, fontFor } from "../lib/browser";
import { absolutePoints, type Annotation } from "../lib/pdf/edit.ts";
import { centerOf, rotateAround, type Box, type Point } from "../lib/pdf/geometry.ts";

const ACCENT = "#6366f1";
const HANDLE_SIZE = 10;
const HANDLE_REACH = 14; // Larger than it looks, so a finger can hit it
const ROTATE_DISTANCE = 30;
const LINE_REACH = 18; // Forgiving hit zone for freehand drawings
const MIN_SIZE = 20;

export type Hit = "body" | "rotate" | `resize-${string}`;

function turnAround(context: CanvasRenderingContext2D, annotation: Annotation) {
  const center = centerOf(annotation);
  context.translate(center.x, center.y);
  context.rotate(annotation.rotation);
  context.translate(-center.x, -center.y);
}

function strokePath(context: CanvasRenderingContext2D, points: Point[], color: string, width: number) {
  if (points.length < 2) return;
  context.strokeStyle = color;
  context.lineWidth = width;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.beginPath();
  context.moveTo(points[0].x, points[0].y);
  points.slice(1).forEach((point) => context.lineTo(point.x, point.y));
  context.stroke();
}

const pictures = new Map<string, HTMLImageElement>();

/** Returns the picture once it is decoded; until then, `onReady` is called when it is. */
function pictureFor(imageData: string, onReady: () => void) {
  let picture = pictures.get(imageData);
  if (!picture) {
    picture = new Image();
    picture.src = imageData;
    pictures.set(imageData, picture);
  }
  if (picture.complete) return picture;
  picture.addEventListener("load", onReady, { once: true });
  return null;
}

export function clearPictures() {
  pictures.clear();
}

export function drawAnnotation(context: CanvasRenderingContext2D, annotation: Annotation, onReady: () => void) {
  context.save();
  turnAround(context, annotation);
  const { x, y, width, height, strokeWidth } = annotation;

  if (annotation.type === "text" && annotation.text) {
    context.font = fontFor(annotation.fontSize);
    context.fillStyle = annotation.color;
    fillTextLines(context, annotation.text, x, y, annotation.fontSize);
  } else if (annotation.type === "draw") {
    strokePath(context, absolutePoints(annotation), annotation.color, strokeWidth);
  } else if (annotation.type === "image" && annotation.imageData) {
    const picture = pictureFor(annotation.imageData, onReady);
    if (picture) context.drawImage(picture, x, y, width, height);
  } else if (annotation.type !== "text") {
    context.beginPath();
    if (annotation.type === "circle") {
      context.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
    } else {
      context.rect(x, y, width, height);
    }
    context.fillStyle = annotation.fillColor;
    context.fill();
    if (strokeWidth > 0) {
      context.strokeStyle = annotation.color;
      context.lineWidth = strokeWidth;
      context.stroke();
    }
  }
  context.restore();
}

export function drawPendingShape(context: CanvasRenderingContext2D, box: Box, round: boolean) {
  context.save();
  context.strokeStyle = ACCENT;
  context.lineWidth = 2;
  context.setLineDash([5, 5]);
  context.beginPath();
  if (round) {
    context.ellipse(box.x + box.width / 2, box.y + box.height / 2, box.width / 2, box.height / 2, 0, 0, Math.PI * 2);
  } else {
    context.rect(box.x, box.y, box.width, box.height);
  }
  context.stroke();
  context.restore();
}

export function drawPendingPath(context: CanvasRenderingContext2D, points: Point[], color: string, width: number) {
  context.save();
  strokePath(context, points, color, width);
  context.restore();
}

function handlesOf({ type, x, y, width, height }: Annotation) {
  // The size of a text box follows its font size
  if (type === "text") return [];
  const middle = { x: x + width / 2, y: y + height / 2 };
  const right = x + width;
  const bottom = y + height;
  return [
    { name: "nw", x, y }, { name: "n", x: middle.x, y }, { name: "ne", x: right, y },
    { name: "e", x: right, y: middle.y }, { name: "se", x: right, y: bottom },
    { name: "s", x: middle.x, y: bottom }, { name: "sw", x, y: bottom }, { name: "w", x, y: middle.y },
  ];
}

export function drawSelection(context: CanvasRenderingContext2D, annotation: Annotation) {
  context.save();
  turnAround(context, annotation);
  context.strokeStyle = ACCENT;
  context.lineWidth = 1.5;
  context.setLineDash([4, 4]);
  context.strokeRect(annotation.x, annotation.y, annotation.width, annotation.height);
  context.setLineDash([]);

  context.fillStyle = "#ffffff";
  for (const handle of handlesOf(annotation)) {
    context.fillRect(handle.x - HANDLE_SIZE / 2, handle.y - HANDLE_SIZE / 2, HANDLE_SIZE, HANDLE_SIZE);
    context.strokeRect(handle.x - HANDLE_SIZE / 2, handle.y - HANDLE_SIZE / 2, HANDLE_SIZE, HANDLE_SIZE);
  }

  const middle = annotation.x + annotation.width / 2;
  context.beginPath();
  context.moveTo(middle, annotation.y);
  context.lineTo(middle, annotation.y - ROTATE_DISTANCE);
  context.stroke();
  context.beginPath();
  context.arc(middle, annotation.y - ROTATE_DISTANCE, 7, 0, Math.PI * 2);
  context.fillStyle = ACCENT;
  context.fill();
  context.restore();
}

function distanceToSegment(point: Point, a: Point, b: Point) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  const along = lengthSquared === 0 ? 0 : ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared;
  const share = Math.max(0, Math.min(1, along));
  return Math.hypot(point.x - (a.x + share * dx), point.y - (a.y + share * dy));
}

/** What is under the pointer. Handles only count when the annotation is selected. */
export function hitTest(point: Point, annotation: Annotation, selected: boolean): Hit | null {
  const local = rotateAround(point, centerOf(annotation), -annotation.rotation);
  const { x, y, width, height } = annotation;

  if (selected) {
    if (Math.hypot(local.x - (x + width / 2), local.y - (y - ROTATE_DISTANCE)) < HANDLE_REACH) return "rotate";
    const handle = handlesOf(annotation).find(
      (h) => Math.abs(local.x - h.x) < HANDLE_REACH && Math.abs(local.y - h.y) < HANDLE_REACH);
    if (handle) return `resize-${handle.name}`;
  }
  if (annotation.type === "draw" && !selected) {
    const points = absolutePoints(annotation);
    const reach = LINE_REACH + annotation.strokeWidth;
    return points.some((p, i) => i > 0 && distanceToSegment(local, points[i - 1], p) < reach) ? "body" : null;
  }
  return local.x >= x && local.x <= x + width && local.y >= y && local.y <= y + height ? "body" : null;
}

export function resize(start: Annotation, handle: string, from: Point, to: Point): Annotation {
  // Measured along the annotation's own sides, so it also works when it is turned
  const delta = rotateAround({ x: to.x - from.x, y: to.y - from.y }, { x: 0, y: 0 }, -start.rotation);
  let { x, y, width, height } = start;
  if (handle.includes("e")) width = Math.max(MIN_SIZE, start.width + delta.x);
  if (handle.includes("s")) height = Math.max(MIN_SIZE, start.height + delta.y);
  if (handle.includes("w")) {
    width = Math.max(MIN_SIZE, start.width - delta.x);
    x = start.x + start.width - width;
  }
  if (handle.includes("n")) {
    height = Math.max(MIN_SIZE, start.height - delta.y);
    y = start.y + start.height - height;
  }
  return { ...start, x, y, width, height };
}
