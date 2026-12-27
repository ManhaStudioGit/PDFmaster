import {
  PDFDocument, PageSizes, concatTransformationMatrix, drawObject,
  popGraphicsState, pushGraphicsState, type PDFImage, type PDFPage,
} from "pdf-lib";
import type { Box } from "./geometry.ts";

function isPng(bytes: Uint8Array) {
  return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
}

/** Trusts the file's content, not its name. */
export function embedImage(doc: PDFDocument, bytes: Uint8Array) {
  return isPng(bytes) ? doc.embedPng(bytes) : doc.embedJpg(bytes);
}

/** Reads the EXIF orientation (1 to 8) that phones store instead of turning the photo. */
export function readOrientation(bytes: Uint8Array): number {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8) return 1;
  try {
    let offset = 2;
    while (offset + 4 <= view.byteLength) {
      const marker = view.getUint16(offset);
      if ((marker & 0xff00) !== 0xff00 || marker === 0xffda) return 1;
      const isExif = marker === 0xffe1 && view.getUint32(offset + 4) === 0x45786966;
      if (isExif) {
        const tiff = offset + 10;
        const little = view.getUint16(tiff) === 0x4949;
        const directory = tiff + view.getUint32(tiff + 4, little);
        const entries = view.getUint16(directory, little);
        for (let i = 0; i < entries; i++) {
          const entry = directory + 2 + i * 12;
          if (view.getUint16(entry, little) === 0x0112) {
            const value = view.getUint16(entry + 8, little);
            return value >= 1 && value <= 8 ? value : 1;
          }
        }
        return 1;
      }
      offset += 2 + view.getUint16(offset + 2);
    }
  } catch {
    // A damaged EXIF block should not stop the photo from being used.
  }
  return 1;
}

function drawOriented(page: PDFPage, image: PDFImage, box: Box, orientation: number) {
  const { x, y, width: w, height: h } = box;
  const matrices: Record<number, [number, number, number, number, number, number]> = {
    1: [w, 0, 0, h, x, y],
    2: [-w, 0, 0, h, x + w, y],
    3: [-w, 0, 0, -h, x + w, y + h],
    4: [w, 0, 0, -h, x, y + h],
    5: [0, -h, -w, 0, x + w, y + h],
    6: [0, -h, w, 0, x, y + h],
    7: [0, h, w, 0, x, y],
    8: [0, h, -w, 0, x + w, y],
  };
  const name = page.node.newXObject("Image", image.ref);
  page.pushOperators(
    pushGraphicsState(),
    concatTransformationMatrix(...matrices[orientation]),
    drawObject(name),
    popGraphicsState(),
  );
}

export type ImagePageOptions = {
  pageSize: "a4" | "letter" | "fit";
  orientation: "portrait" | "landscape";
  margin: number;
};

/** The page a picture gets, and the centered place of the picture on it. */
export function placePicture(picture: { width: number; height: number }, { pageSize, orientation, margin }: ImagePageOptions): { page: { width: number; height: number }; picture: Box } {
  if (pageSize === "fit") return { page: picture, picture: { x: 0, y: 0, ...picture } };
  const [short, long] = pageSize === "a4" ? PageSizes.A4 : PageSizes.Letter;
  const page = orientation === "portrait" ? { width: short, height: long } : { width: long, height: short };
  const scale = Math.min((page.width - margin * 2) / picture.width, (page.height - margin * 2) / picture.height);
  const width = picture.width * scale;
  const height = picture.height * scale;
  return { page, picture: { x: (page.width - width) / 2, y: (page.height - height) / 2, width, height } };
}

export async function addImagePage(doc: PDFDocument, bytes: Uint8Array, options: ImagePageOptions) {
  const image = await embedImage(doc, bytes);
  const orientation = readOrientation(bytes);
  const sideways = orientation >= 5;
  const width = sideways ? image.height : image.width;
  const height = sideways ? image.width : image.height;

  const { page: size, picture } = placePicture({ width, height }, options);
  // PDF measures from the bottom of the page. The picture is centered, so that makes no difference.
  drawOriented(doc.addPage([size.width, size.height]), image, picture, orientation);
}
