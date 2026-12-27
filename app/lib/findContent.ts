import { WHOLE } from "./cropBox.ts";
import type { Box } from "./pdf/geometry.ts";

/** The smallest frame around everything that differs from the color of the top left corner, with a little room. */
export function contentBox({ data, width, height }: { data: Uint8ClampedArray; width: number; height: number }, room = 0.015): Box {
  const differs = (index: number) =>
    Math.abs(data[index] - data[0]) + Math.abs(data[index + 1] - data[1]) + Math.abs(data[index + 2] - data[2]) > 45;
  let left = width;
  let right = -1;
  let top = height;
  let bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!differs((y * width + x) * 4)) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = y;
    }
  }
  if (right < 0) return WHOLE;
  const x = Math.max(0, left / width - room);
  const y = Math.max(0, top / height - room);
  return { x, y, width: Math.min(1, (right + 1) / width + room) - x, height: Math.min(1, (bottom + 1) / height + room) - y };
}

/** Reads the pixels of a small picture that is already on the page. */
export async function pixelsOf(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.drawImage(image, 0, 0);
  return context.getImageData(0, 0, canvas.width, canvas.height);
}
