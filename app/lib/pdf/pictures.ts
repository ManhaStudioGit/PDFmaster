import { PDFDocument } from "pdf-lib";
import { addImagePage, type ImagePageOptions } from "./images.ts";

export type NamedPicture = { name: string; bytes: () => Promise<Uint8Array> };

export class PictureError extends Error {
  readonly fileName: string;

  constructor(fileName: string, options?: ErrorOptions) {
    super(`${fileName} couldn't be opened.`, options);
    this.fileName = fileName;
  }
}

/** Puts each picture on a page of its own. */
export async function picturesToPdf(pictures: NamedPicture[], options: ImagePageOptions, onPage?: (done: number) => void) {
  const doc = await PDFDocument.create();
  for (const [index, picture] of pictures.entries()) {
    onPage?.(index + 1);
    try {
      await addImagePage(doc, await picture.bytes(), options);
    } catch (error) {
      throw new PictureError(picture.name, { cause: error });
    }
  }
  return doc.save();
}
