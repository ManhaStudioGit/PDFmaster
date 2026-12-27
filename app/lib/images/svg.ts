import { ReadableError } from "../pdfErrors.ts";

const toPixels = (length: string | null) => {
  const match = /^\s*(\d*\.?\d+)\s*(px|pt|mm|cm|in)?\s*$/.exec(length ?? "");
  return match ? Number(match[1]) * { px: 1, pt: 4 / 3, mm: 96 / 25.4, cm: 96 / 2.54, in: 96 }[match[2] ?? "px"]! : null;
};

/** Gives a drawing a size of its own, because some browsers can't draw it without one. */
export async function sizedSvg(file: File) {
  const svg = new DOMParser().parseFromString(await file.text(), "image/svg+xml");
  const root = svg.documentElement;
  if (root.localName !== "svg") throw new ReadableError(`${file.name} is not a real SVG file.`);
  const [, , boxWidth, boxHeight] = (root.getAttribute("viewBox") ?? "").split(/[\s,]+/).map(Number);
  const ratio = boxWidth > 0 && boxHeight > 0 ? boxWidth / boxHeight : null;
  let width = toPixels(root.getAttribute("width"));
  let height = toPixels(root.getAttribute("height"));
  if (width && !height) height = ratio ? width / ratio : width;
  else if (height && !width) width = ratio ? height * ratio : height;
  else if (!width || !height) [width, height] = ratio ? [boxWidth, boxHeight] : [300, 150];
  // Without a view box, a new size would cut the drawing instead of making it larger.
  if (!ratio) root.setAttribute("viewBox", `0 0 ${width} ${height}`);
  root.setAttribute("width", `${width}`);
  root.setAttribute("height", `${height}`);
  return new File([new XMLSerializer().serializeToString(svg)], file.name, { type: "image/svg+xml" });
}
