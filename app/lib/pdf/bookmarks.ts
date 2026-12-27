import {
  PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFNull, PDFNumber, PDFRef, PDFString,
  type PDFObject, type PDFPage,
} from "pdf-lib";

/** `Page` is a page number while reading and a page of the new file while writing. */
export type Bookmark<Page> = {
  title: string;
  /** Headings that only group others have no page. */
  page?: Page;
  /** Where on the page, and how large. */
  view: PDFObject[];
  children: Bookmark<Page>[];
};

const name = PDFName.of;
const isText = (object: unknown): object is PDFString | PDFHexString => object instanceof PDFString || object instanceof PDFHexString;

/** Finds a place that is stored under a name. The names form a tree of lists. */
function findNamed(node: PDFObject | undefined, wanted: string, seen = new Set<PDFObject>()): PDFObject | undefined {
  if (!(node instanceof PDFDict) || seen.has(node)) return undefined;
  seen.add(node);
  const names = node.lookup(name("Names"));
  if (names instanceof PDFArray) {
    for (let i = 0; i + 1 < names.size(); i += 2) {
      const key = names.lookup(i);
      if (isText(key) && key.decodeText() === wanted) return names.lookup(i + 1);
    }
  }
  const kids = node.lookup(name("Kids"));
  if (!(kids instanceof PDFArray)) return undefined;
  for (let i = 0; i < kids.size(); i++) {
    const found = findNamed(kids.lookup(i), wanted, seen);
    if (found) return found;
  }
  return undefined;
}

export function readBookmarks(doc: PDFDocument): Bookmark<number>[] {
  const { catalog } = doc;
  const pages = doc.getPages();
  const seen = new Set<PDFObject>();

  const resolve = (target: PDFObject | undefined): PDFArray | undefined => {
    if (target instanceof PDFArray) return target;
    if (target instanceof PDFDict) return resolve(target.lookup(name("D")));
    if (target instanceof PDFName) {
      const places = catalog.lookup(name("Dests"));
      const found = places instanceof PDFDict ? places.lookup(target) : undefined;
      return found instanceof PDFName ? undefined : resolve(found);
    }
    if (!isText(target)) return undefined;
    const tree = catalog.lookup(name("Names"));
    const found = tree instanceof PDFDict ? findNamed(tree.lookup(name("Dests")), target.decodeText()) : undefined;
    return isText(found) ? undefined : resolve(found);
  };

  const readList = (first: PDFObject | undefined): Bookmark<number>[] => {
    const list: Bookmark<number>[] = [];
    // A damaged file can point back to an earlier bookmark.
    for (let item = first; item instanceof PDFDict && !seen.has(item); item = item.lookup(name("Next"))) {
      seen.add(item);
      const title = item.lookup(name("Title"));
      const action = item.lookup(name("A"));
      const inside = action instanceof PDFDict && action.lookup(name("S")) === name("GoTo") ? action.lookup(name("D")) : undefined;
      const place = resolve(item.lookup(name("Dest")) ?? inside);
      const ref = place && place.size() > 0 ? place.get(0) : undefined;
      const index = pages.findIndex((page) => page.ref === ref);
      list.push({
        title: isText(title) ? title.decodeText() : "",
        page: ref instanceof PDFRef && index >= 0 ? index : undefined,
        view: place ? place.asArray().slice(1).filter((part) => part instanceof PDFName || part instanceof PDFNumber || part === PDFNull) : [],
        children: readList(item.lookup(name("First"))),
      });
    }
    return list;
  };

  const outlines = catalog.lookup(name("Outlines"));
  return outlines instanceof PDFDict ? readList(outlines.lookup(name("First"))) : [];
}

/** Points the bookmarks at the new pages. A bookmark of a missing page goes, and what was under it moves up. */
export function keepBookmarks<Page>(list: Bookmark<number>[], pageOf: Map<number, Page>): Bookmark<Page>[] {
  return list.flatMap(({ title, page, view, children }) => {
    const kept = keepBookmarks(children, pageOf);
    const target = page === undefined ? undefined : pageOf.get(page);
    if (target === undefined && (page !== undefined || kept.length === 0)) return kept;
    return [{ title, page: target, view, children: kept }];
  });
}

export function addBookmarks(doc: PDFDocument, bookmarks: Bookmark<PDFPage>[]) {
  if (bookmarks.length === 0) return;
  const { context } = doc;

  const write = (list: Bookmark<PDFPage>[], parent: PDFRef): PDFDict => {
    const refs = list.map(() => context.nextRef());
    list.forEach(({ title, page, view, children }, index) => {
      const item = children.length ? write(children, refs[index]) : context.obj({});
      // A minus sign means the list under it starts closed.
      if (children.length) item.set(name("Count"), context.obj(-children.length));
      item.set(name("Title"), PDFHexString.fromText(title));
      item.set(name("Parent"), parent);
      if (index > 0) item.set(name("Prev"), refs[index - 1]);
      if (index < refs.length - 1) item.set(name("Next"), refs[index + 1]);
      if (page) item.set(name("Dest"), context.obj([page.ref, ...(view.length ? view : [name("Fit")])]));
      context.assign(refs[index], item);
    });
    return context.obj({ First: refs[0], Last: refs[refs.length - 1] });
  };

  const root = context.nextRef();
  const outlines = write(bookmarks, root);
  outlines.set(name("Type"), name("Outlines"));
  outlines.set(name("Count"), context.obj(bookmarks.length));
  context.assign(root, outlines);
  doc.catalog.set(name("Outlines"), root);
}
