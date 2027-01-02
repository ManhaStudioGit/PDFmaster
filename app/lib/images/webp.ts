import { ReadableError } from "../pdfErrors.ts";
import { drawImage, openImage } from "./picture.ts";

/** WebP has no room for larger numbers. */
const LONGEST = 16383;
const TOO_LARGE = "This picture couldn't be changed. It may be too large for this device.";

const ownEncoder = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", quality / 100));

/** Safari can show WebP but not write it, so there the picture is written by libwebp. */
async function writtenByLibwebp(canvas: HTMLCanvasElement, quality: number) {
  const { default: encode } = await import("@jsquash/webp/encode");
  const pixels = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
  // Browsers also keep every pixel at 100.
  return new Blob([await encode(pixels, quality === 100 ? { lossless: 1 } : { quality })], { type: "image/webp" });
}

/** Saves a picture as WebP. See-through places stay see-through. */
export async function pictureToWebp(file: Blob, quality: number) {
  const image = await openImage(file);
  const { naturalWidth: width, naturalHeight: height } = image;
  if (width > LONGEST || height > LONGEST) {
    throw new ReadableError(`WebP pictures can have at most ${LONGEST} pixels on a side. This one has ${width} × ${height}. Make it smaller with Resize images first.`);
  }
  const canvas = drawImage(image, { size: { width, height } });
  const made = await ownEncoder(canvas, quality);
  if (!made) throw new ReadableError(TOO_LARGE);
  return made.type === "image/webp" ? made : writtenByLibwebp(canvas, quality);
}
