import {
  PDFArray, PDFDict, PDFDocument, PDFName, PDFNull, PDFRawStream, PDFRef, PDFStream,
  decodePDFRawStream, degrees, type PDFPage,
} from "pdf-lib";
import { addBookmarks, keepBookmarks, readBookmarks, type Bookmark } from "./bookmarks.ts";
import { normalizeRotation } from "./geometry.ts";
import { blanksBefore } from "../pageOrder.ts";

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

/** Points at one page of one of the files being combined. `turn` is clockwise, on top of the turn it already has. */
export type PageRef = { file: number; index: number; turn?: number };
/** An empty page. */
export type BlankPage = { blank: { width: number; height: number } };
const isRef = (page: PageRef | BlankPage): page is PageRef => !("blank" in page);

type CombineOptions = {
  onProgress?: (done: number) => void;
  /** Joins the bookmarks of the files in one list. Those of pages that are left out go too. */
  bookmarks?: boolean;
  /** Adds a blank page where a file would start on the back of a sheet. */
  newSheets?: boolean;
};

/** Builds one file from pages of several files, in the given order. A page can be used more than once. */
export async function combinePages(
  files: (() => Promise<PDFDocument>)[],
  order: (PageRef | BlankPage)[],
  { onProgress, bookmarks = false, newSheets = false }: CombineOptions = {},
) {
  const merged = await PDFDocument.create();
  /** The new pages, at their place in the order. */
  const copied: PDFPage[] = [];
  const joined: Bookmark<PDFPage>[] = [];
  for (let file = 0; file < files.length; file++) {
    const places = order.flatMap((page, place) => (isRef(page) && page.file === file ? [{ place, index: page.index }] : []));
    const indices = places.map(({ index }) => index);
    const source = indices.length ? await files[file]() : null;
    // Copying blanks the pages that are left out, so the bookmarks are read first.
    const found = source && bookmarks ? readBookmarks(source) : [];
    const pages = source ? await copyPagesCleanly(merged, source, indices) : [];
    places.forEach(({ place }, position) => { copied[place] = pages[position]; });
    // Bookmarks lead to the first copy of a page.
    const pageOf = new Map(indices.map((index, position) => [index, pages[position]] as const).reverse());
    joined.push(...keepBookmarks(found, pageOf));
    onProgress?.(file + 1);
  }
  const blanks = newSheets ? blanksBefore(order.filter(isRef).map((ref) => ref.file)) : [];
  order.forEach((wanted, position) => {
    if (!isRef(wanted)) {
      merged.addPage([wanted.blank.width, wanted.blank.height]);
      return;
    }
    if (blanks[position]) {
      const { width, height } = merged.getPage(merged.getPageCount() - 1).getSize();
      merged.addPage([width, height]);
    }
    const page = merged.addPage(copied[position]);
    if (wanted.turn) page.setRotation(degrees(normalizeRotation(page.getRotation().angle + wanted.turn)));
  });
  addBookmarks(merged, joined);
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
