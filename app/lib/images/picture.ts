import type { Box } from "../pdf/geometry.ts";
import { ReadableError } from "../pdfErrors.ts";

export type PictureType = "image/jpeg" | "image/png" | "image/webp";
export type Size = { width: number; height: number };

export const PICTURE_TYPES: Record<PictureType, { name: string; ending: string }> = {
  "image/jpeg": { name: "JPG", ending: ".jpg" },
  "image/png": { name: "PNG", ending: ".png" },
  "image/webp": { name: "WebP", ending: ".webp" },
};
const isPictureType = (type: string): type is PictureType => type in PICTURE_TYPES;

/** The kind to save a picture as when the person wants to keep its kind. Kinds browsers can't write become PNG. */
export const sameType = (file: Blob): PictureType => (isPictureType(file.type) ? file.type : "image/png");
export const endingOf = (blob: Blob) => (isPictureType(blob.type) ? PICTURE_TYPES[blob.type].ending : "");

/** Browsers can't draw on anything larger than this. */
const LONGEST = 16384;
const MOST_PIXELS = 200e6;

/** The last picture that was opened, because one is often drawn many times. */
let last: { file: Blob; image: Promise<HTMLImageElement> } | null = null;

/** Opens a picture the way it is displayed, so phone photos are the right way up. */
export function openImage(file: Blob): Promise<HTMLImageElement> {
  if (last?.file === file) return last.image;
  const load = async () => {
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      return image;
    } finally {
      URL.revokeObjectURL(url);
    }
  };
  last = { file, image: load() };
  return last.image;
}

export function forgetImage() {
  last = null;
}

export function newCanvas(width: number, height: number) {
  if (width > LONGEST || height > LONGEST || width * height > MOST_PIXELS) {
    throw new ReadableError(`${width} × ${height} pixels is too large for a browser. Choose a smaller size.`);
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return { canvas, context: canvas.getContext("2d")! };
}

type DrawOptions = {
  /** The size of the new picture. */
  size: Size;
  /** The part of the picture to use, in its own pixels. */
  part?: Box;
  /** Where that part goes in the new picture. Everywhere is the default. */
  place?: Box;
  background?: string;
};

/** Draws a picture in a new size. Large steps down are done in halves, which keeps fine lines smooth. */
export function drawImage(image: HTMLImageElement | HTMLCanvasElement, { size, part, place, background }: DrawOptions) {
  const natural = image instanceof HTMLImageElement ? { width: image.naturalWidth, height: image.naturalHeight } : image;
  let source: HTMLImageElement | HTMLCanvasElement = image;
  let from = part ?? { x: 0, y: 0, width: natural.width, height: natural.height };
  const to = place ?? { x: 0, y: 0, ...size };
  while (from.width > to.width * 2 && from.height > to.height * 2) {
    const half = newCanvas(Math.ceil(from.width / 2), Math.ceil(from.height / 2));
    half.context.imageSmoothingQuality = "high";
    half.context.drawImage(source, from.x, from.y, from.width, from.height, 0, 0, half.canvas.width, half.canvas.height);
    source = half.canvas;
    from = { x: 0, y: 0, width: half.canvas.width, height: half.canvas.height };
  }
  const { canvas, context } = newCanvas(size.width, size.height);
  if (background) {
    context.fillStyle = background;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  context.imageSmoothingQuality = "high";
  context.drawImage(source, from.x, from.y, from.width, from.height, to.x, to.y, to.width, to.height);
  return canvas;
}

export function encodePicture(canvas: HTMLCanvasElement, type: PictureType, quality = 0.9) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) reject(new ReadableError("This device ran out of memory for the picture. Try a smaller size."));
      // A browser that can't write a kind quietly gives a PNG instead.
      else if (blob.type !== type) reject(new ReadableError(`This browser can't save ${PICTURE_TYPES[type].name} pictures. Choose another format, or use Chrome, Edge or Firefox.`));
      else resolve(blob);
    }, type, quality);
  });
}

export type SaveOptions = { type: PictureType; quality?: number; background?: string };

/** Draws the whole picture and saves it. JPG has no see-through parts, so those get a color. */
export async function convertPicture(file: Blob, { type, quality, background = "#ffffff" }: SaveOptions, size?: Size) {
  const image = await openImage(file);
  const canvas = drawImage(image, {
    size: size ?? { width: image.naturalWidth, height: image.naturalHeight },
    background: type === "image/jpeg" ? background : undefined,
  });
  return encodePicture(canvas, type, quality);
}
