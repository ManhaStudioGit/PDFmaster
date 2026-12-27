import assert from "node:assert/strict";
import { test } from "node:test";
import {
  blanksBefore, fileOrder, formatSize, idsBetween, moveFile, moveItems, pageRanges, parsePageRanges, pdfFileName, returnPage, stepItems,
} from "../app/lib/pageOrder.ts";

const list = (text: string) => [...text].map((id) => ({ id }));
const read = (items: { id: string }[]) => items.map((item) => item.id).join("");

test("moving forward lands after the target, moving back lands before it", () => {
  assert.equal(read(moveItems(list("abcde"), ["b"], "b", "d")), "acdbe");
  assert.equal(read(moveItems(list("abcde"), ["d"], "d", "b")), "adbce");
});

test("several pages move together and keep their order", () => {
  assert.equal(read(moveItems(list("abcdef"), ["b", "e"], "b", "f")), "acdfbe");
  assert.equal(read(moveItems(list("abcdef"), ["e", "b"], "e", "a")), "beacdf");
  assert.equal(read(moveItems(list("abcdef"), ["b", "c"], "b", "c")), "abcdef");
});

test("pages can move without dragging", () => {
  assert.equal(read(stepItems(list("abcde"), ["c"], "earlier")), "acbde");
  assert.equal(read(stepItems(list("abcde"), ["c"], "later")), "abdce");
  assert.equal(read(stepItems(list("abcde"), ["a"], "earlier")), "abcde");
  assert.equal(read(stepItems(list("abcde"), ["e"], "later")), "abcde");
  assert.equal(read(stepItems(list("abcde"), ["b", "d"], "start")), "bdace");
  assert.equal(read(stepItems(list("abcde"), ["b", "d"], "end")), "acebd");
  assert.equal(read(stepItems(list("abcde"), ["b", "d"], "later")), "acebd");
});

test("moving a file moves all its pages, even when they were mixed", () => {
  const pages = [..."AABACB"].map((fileId, index) => ({ fileId, id: index }));
  const letters = (items: typeof pages) => items.map((page) => page.fileId).join("");
  assert.equal(letters(moveFile(pages, "A", "C")), "BCAAAB");
  assert.equal(letters(moveFile(pages, "C", "A")), "CAABAB");
  assert.deepEqual(fileOrder(pages), ["A", "B", "C"]);
});

test("ranges and shift selection", () => {
  assert.equal(pageRanges([1, 2, 3, 6]), "1-3, 6");
  assert.equal(pageRanges([3, 1, 2]), "3, 1-2");
  assert.equal(pageRanges([]), "");
  assert.deepEqual(idsBetween(["a", "b", "c", "d"], "d", "b"), ["b", "c", "d"]);
  assert.deepEqual(idsBetween(["a", "b"], "gone", "b"), ["b"]);
});

test("typed page numbers are read, and nonsense is refused", () => {
  assert.deepEqual(parsePageRanges("1-3, 6", 8), [1, 2, 3, 6]);
  assert.deepEqual(parsePageRanges(" 5 - 4;2, 2 ", 8), [2, 4, 5]);
  assert.deepEqual(parsePageRanges("", 8), []);
  assert.deepEqual(["9", "0", "a", "1-", "1-99999999"].map((text) => parsePageRanges(text, 8)), [null, null, null, null, null]);
});

test("a page that comes back goes next to the pages of its file", () => {
  const page = (fileId: string, index: number) => ({ fileId, index });
  const order = (pages: { fileId: string; index: number }[]) => pages.map(({ fileId, index }) => fileId + index).join(" ");
  const pages = [page("a", 0), page("a", 2), page("b", 1)];
  assert.equal(order(returnPage(pages, page("a", 1))), "a0 a1 a2 b1");
  assert.equal(order(returnPage(pages, page("b", 0))), "a0 a2 b0 b1");
  assert.equal(order(returnPage(pages, page("c", 0))), "a0 a2 b1 c0");
});

test("file names and sizes", () => {
  assert.equal(pdfFileName("a/b: c.pdf", "x"), "ab c.pdf");
  assert.equal(pdfFileName("  ", "merged"), "merged.pdf");
  assert.equal(pdfFileName("..", "merged"), "merged.pdf");
  assert.equal(pdfFileName("চুক্তি", "x"), "চুক্তি.pdf");
  assert.equal(formatSize(640_400), "640 KB");
  assert.equal(formatSize(2_140_000), "2.1 MB");
});

test("blank pages go where a file would start on the back of a sheet", () => {
  assert.deepEqual(blanksBefore(["a", "b", "b", "c", "a"]), [false, true, false, false, false]);
});
