import {
  PDFArray, PDFDict, PDFDocument, PDFName, PDFNull, PDFRawStream, PDFRef, PDFStream,
  decodePDFRawStream, degrees, type PDFPage,
} from "pdf-lib";
import { normalizeRotation } from "./geometry.ts";

function decodedContents(page: PDFPage): string | null {
  const contents = page.node.Contents();
  const streams = contents instanceof PDFArray
    ? contents.asArray().map((item) => page.doc.context.lookup(item))
    : [contents];
  let text = "";
  for (const stream of streams) {
    if (!stream) continue;
    if (!(stream instanceof PDFRawStream)) return null;
    try {
      text += new TextDecoder("latin1").decode(decodePDFRawStream(stream).decode()) + "\n";
    } catch {
      return null;
    }
  }
  return text;
}

/**
 * Many PDFs share one list of pictures between all pages. Without this, a picture that only
 * appears on a removed page would still be stored in the new file.
 */
function dropUnusedPictures(page: PDFPage) {
  const { context } = page.doc;
  const resources = page.node.Resources();
  const pictures = resources?.lookup(PDFName.of("XObject"));
  if (!resources || !(pictures instanceof PDFDict)) return;

  const contents = decodedContents(page);
  if (contents === null) return;

  const entries = pictures.entries();
  const borrowsNames = entries.some(([, value]) => {
    const object = context.lookup(value);
    return object instanceof PDFStream
      && object.dict.lookup(PDFName.of("Subtype")) === PDFName.of("Form")
      && !object.dict.has(PDFName.of("Resources"));
  });
  // An older kind of nested drawing uses the page's names itself, so nothing is safe to drop.
  if (borrowsNames) return;

  const used = entries.filter(([name]) => name.asString().includes("#") || contents.includes(name.asString()));
  if (used.length === entries.length) return;

  const keptPictures = context.obj({});
  for (const [name, value] of used) keptPictures.set(name, value);
  const ownResources = resources.clone(context);
  ownResources.set(PDFName.of("XObject"), keptPictures);
  page.node.set(PDFName.of("Resources"), ownResources);
}

/**
 * Copies pages into another document without bringing the other pages along.
 *
 * Links, comments and form fields point at pages. When pdf-lib copies one page it follows
 * those pointers, so the content of removed pages can stay hidden inside the new file.
 * Everything that belongs to a page that is not wanted is blanked in the source first.
 * The source document must not be used again afterwards.
 */
export async function copyPagesCleanly(target: PDFDocument, source: PDFDocument, indices: number[]) {
  const wanted = new Set(indices);
  const pages = source.getPages();

  pages.forEach((page, index) => {
    if (wanted.has(index)) {
      if (wanted.size < pages.length) dropUnusedPictures(page);
      return;
    }
    const annotations = page.node.Annots();
    annotations?.asArray().forEach((item) => {
      if (item instanceof PDFRef) source.context.assign(item, PDFNull);
    });
  });
  pages.forEach((page, index) => {
    if (!wanted.has(index)) source.context.assign(page.ref, PDFNull);
  });

  return target.copyPages(source, indices);
}

/** Points at one page of one of the files being combined. */
export type PageRef = { file: number; index: number };

/** Builds one file from pages of several files, in the given order. Each page may be used once. */
export async function combinePages(
  files: (() => Promise<PDFDocument>)[],
  order: PageRef[],
  onProgress?: (done: number) => void,
) {
  const merged = await PDFDocument.create();
  const copied: Map<number, PDFPage>[] = [];
  for (let file = 0; file < files.length; file++) {
    const indices = order.filter((ref) => ref.file === file).map((ref) => ref.index);
    const pages = indices.length ? await copyPagesCleanly(merged, await files[file](), indices) : [];
    copied.push(new Map(indices.map((index, position) => [index, pages[position]])));
    onProgress?.(file + 1);
  }
  order.forEach(({ file, index }) => merged.addPage(copied[file].get(index)!));
  return merged.save();
}

/** Keeps only the given pages, in the given order. */
export async function extractPages(source: PDFDocument, indices: number[]) {
  const result = await PDFDocument.create();
  const pages = await copyPagesCleanly(result, source, indices);
  pages.forEach((page) => result.addPage(page));
  return result.save();
}

/** Turns pages clockwise, on top of any rotation they already have. */
export async function rotatePages(doc: PDFDocument, turns: number[]) {
  doc.getPages().forEach((page, index) => {
    if (turns[index]) page.setRotation(degrees(normalizeRotation(page.getRotation().angle + turns[index])));
  });
  return doc.save();
}
