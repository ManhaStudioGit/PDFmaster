import { PDFDocument } from "pdf-lib";
import { BASELINE, LINE_HEIGHT, type TextRasterizer } from "./pdf/text.ts";

export async function loadForSaving(file: File) {
  return PDFDocument.load(await file.arrayBuffer());
}

export function pdfBlob(bytes: Uint8Array) {
  return new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
}

export function canvasToBytes(canvas: HTMLCanvasElement, type: "image/png" | "image/jpeg", quality?: number) {
  return new Promise<Uint8Array>((resolve, reject) => {
    canvas.toBlob(async (blob) => {
      if (blob) resolve(new Uint8Array(await blob.arrayBuffer()));
      else reject(new Error("This device ran out of memory for the page image."));
    }, type, quality);
  });
}

const FONT_FAMILY = "Helvetica, Arial, sans-serif";
export const fontFor = (size: number, bold = false) => `${bold ? "bold " : ""}${size}px ${FONT_FAMILY}`;

export function measureText(text: string, size: number, bold = false) {
  const context = document.createElement("canvas").getContext("2d")!;
  context.font = fontFor(size, bold);
  const lines = text.split("\n");
  return {
    width: Math.max(1, ...lines.map((line) => context.measureText(line).width)),
    height: lines.length * size * LINE_HEIGHT,
  };
}

export function fillTextLines(context: CanvasRenderingContext2D, text: string, x: number, y: number, size: number) {
  context.textBaseline = "alphabetic";
  text.split("\n").forEach((line, index) => {
    context.fillText(line, x, y + (index * LINE_HEIGHT + BASELINE) * size);
  });
}

export const rasterizeText: TextRasterizer = async (text, { size, color, bold }) => {
  const { width, height } = measureText(text, size, bold);
  const scale = 4;
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(width * scale);
  canvas.height = Math.ceil(height * scale);
  const context = canvas.getContext("2d")!;
  context.scale(scale, scale);
  context.font = fontFor(size, bold);
  context.fillStyle = color;
  fillTextLines(context, text, 0, 0, size);
  return { bytes: await canvasToBytes(canvas, "image/png"), width, height };
};

/** Opens a picture as it is displayed, so phone photos are the right way up. */
async function openPicture(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function drawPicture(image: HTMLImageElement, scale: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export async function readPicture(file: File) {
  const canvas = drawPicture(await openPicture(file), 1);
  const imageData = file.type === "image/jpeg"
    ? canvas.toDataURL("image/jpeg", 0.92)
    : canvas.toDataURL("image/png");
  return { imageData, width: canvas.width, height: canvas.height };
}

/** A small copy to show, with the size of the original. */
export async function previewPicture(file: File, longSide = 600) {
  const image = await openPicture(file);
  const { naturalWidth: width, naturalHeight: height } = image;
  return { width, height, url: drawPicture(image, Math.min(1, longSide / Math.max(width, height))).toDataURL("image/png") };
}

export const PICTURE_FAILED = "This picture couldn't be opened. Try another PNG or JPG file.";
