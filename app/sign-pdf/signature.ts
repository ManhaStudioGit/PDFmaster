import { fontFor } from "../lib/browser";

/** A signature as a picture without empty edges. */
export type SignaturePicture = { imageData: string; width: number; height: number };

export const PAD = { width: 1200, height: 450 };
export const SIGNATURE_FONT = `"Brush Script MT", "Segoe Script", "Snell Roundhand", "Lucida Handwriting", cursive`;

/** Cuts away the empty space around the ink. Gives null when nothing was drawn. */
export function trimSignature(canvas: HTMLCanvasElement): SignaturePicture | null {
  const { width, height } = canvas;
  const { data } = canvas.getContext("2d")!.getImageData(0, 0, width, height);
  let [left, top, right, bottom] = [width, height, -1, -1];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] === 0) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  if (right < 0) return null;
  const trimmed = document.createElement("canvas");
  trimmed.width = right - left + 1;
  trimmed.height = bottom - top + 1;
  trimmed.getContext("2d")!.drawImage(canvas, -left, -top);
  return { imageData: trimmed.toDataURL("image/png"), width: trimmed.width, height: trimmed.height };
}

/** Writes a name the way a signature looks. Long names shrink to fit. */
export function typedSignature(name: string, color: string) {
  const canvas = document.createElement("canvas");
  canvas.width = PAD.width;
  canvas.height = PAD.height;
  const context = canvas.getContext("2d")!;
  const room = PAD.width - 160;
  context.font = `200px ${SIGNATURE_FONT}`;
  const size = Math.min(200, (200 * room) / context.measureText(name).width);
  context.font = `${size}px ${SIGNATURE_FONT}`;
  context.fillStyle = color;
  context.textBaseline = "middle";
  context.fillText(name, 80, PAD.height / 2);
  return trimSignature(canvas);
}

/** Today's date, written the way this device writes dates. */
export function todaysDate() {
  return new Date().toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
}

/** A line of plain letters as a picture, `height` points tall. */
export function plainWords(text: string, color: string, height: number) {
  const sharpness = 6;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d")!;
  const font = fontFor(height * 0.8 * sharpness);
  context.font = font;
  const width = context.measureText(text).width;
  canvas.width = Math.ceil(width);
  canvas.height = height * sharpness;
  context.font = font;
  context.fillStyle = color;
  context.textBaseline = "middle";
  context.fillText(text, 0, canvas.height / 2);
  return { imageData: canvas.toDataURL("image/png"), width: width / sharpness, height };
}
