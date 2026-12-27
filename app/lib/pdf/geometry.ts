import { PDFName, PDFNumber, degrees, type PDFPage } from "pdf-lib";

/**
 * Previews are measured in "view" coordinates: PDF points from the top-left corner of the
 * page as it is displayed. A saved PDF uses its own origin, crop box and page rotation.
 * Every tool that places something on a page converts between the two here, so the saved
 * file matches the preview.
 */
export type Point = { x: number; y: number };
export type Box = Point & { width: number; height: number };

export type PageView = {
  width: number;
  height: number;
  /** Clockwise page rotation: 0, 90, 180 or 270. */
  rotation: number;
  /** View units per PDF point. 1 unless the page sets UserUnit. */
  unit: number;
  toPdf: (point: Point) => Point;
};

export function normalizeRotation(angle: number) {
  return ((Math.round(angle / 90) * 90) % 360 + 360) % 360;
}

/** The box between two points, whichever direction the pointer moved. */
export function boxFromPoints(a: Point, b: Point): Box {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(a.x - b.x),
    height: Math.abs(a.y - b.y),
  };
}

export function rotateAround(point: Point, center: Point, radians: number): Point {
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const dx = point.x - center.x;
  const dy = point.y - center.y;
  return { x: center.x + dx * cos - dy * sin, y: center.y + dx * sin + dy * cos };
}

function visibleBox(page: PDFPage): Box {
  const media = page.getMediaBox();
  const crop = page.getCropBox();
  const left = Math.max(media.x, crop.x);
  const bottom = Math.max(media.y, crop.y);
  const right = Math.min(media.x + media.width, crop.x + crop.width);
  const top = Math.min(media.y + media.height, crop.y + crop.height);
  return right > left && top > bottom
    ? { x: left, y: bottom, width: right - left, height: top - bottom }
    : media;
}

export function getPageView(page: PDFPage): PageView {
  const box = visibleBox(page);
  const rotation = normalizeRotation(page.getRotation().angle);
  const userUnit = page.node.lookup(PDFName.of("UserUnit"));
  const unit = userUnit instanceof PDFNumber && userUnit.asNumber() > 0 ? userUnit.asNumber() : 1;
  const sideways = rotation === 90 || rotation === 270;
  const right = box.x + box.width;
  const top = box.y + box.height;

  return {
    width: (sideways ? box.height : box.width) * unit,
    height: (sideways ? box.width : box.height) * unit,
    rotation,
    unit,
    toPdf: (point) => {
      const x = point.x / unit;
      const y = point.y / unit;
      if (rotation === 90) return { x: box.x + y, y: box.y + x };
      if (rotation === 180) return { x: right - x, y: box.y + y };
      if (rotation === 270) return { x: right - y, y: top - x };
      return { x: box.x + x, y: top - y };
    },
  };
}

/** PDF angles run counter-clockwise; `radians` is clockwise, as in CSS and canvas. */
export function toPdfAngle(view: PageView, radians: number) {
  return degrees(view.rotation - (radians * 180) / Math.PI);
}

export function centerOf(box: Box): Point {
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** pdf-lib drawing options for a box that is turned around its own center. */
export function placeBox(view: PageView, box: Box, radians = 0) {
  const bottomLeft = rotateAround({ x: box.x, y: box.y + box.height }, centerOf(box), radians);
  return {
    ...view.toPdf(bottomLeft),
    width: box.width / view.unit,
    height: box.height / view.unit,
    rotate: toPdfAngle(view, radians),
  };
}
