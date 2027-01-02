import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { PDFDocument } from "@cantoo/pdf-lib";
import { withDensity } from "../app/lib/cad/density.ts";
import { lineWidth, pixelsFor, placeOnPaper, ratioThatFits, type PaperSettings } from "../app/lib/cad/paper.ts";
import { cutPage, findPages, longSide } from "../app/lib/cad/pages.ts";
import { sheetsToPdf } from "../app/lib/cad/pdf.ts";
import { startReader } from "../app/lib/cad/reader.ts";
import { PAINT, STEP, inkOf, unpackShapes } from "../app/lib/cad/shapes.ts";

const CAD = new URL("../app/lib/cad/", import.meta.url);
const reader = await startReader(
  await WebAssembly.compile(await readFile(new URL("reader.wasm", CAD))),
  new Uint8Array(await readFile(new URL("LiberationSans-Regular.ttf", CAD))),
);
const dxf = (...entities: (string | number)[][]) =>
  new TextEncoder().encode(["0", "SECTION", "2", "ENTITIES", ...entities.flat(), "0", "ENDSEC", "0", "EOF", ""].join("\n"));
const line = (x1: number, y1: number, x2: number, y2: number, color = 1) =>
  [0, "LINE", 8, 0, 62, color, 10, x1, 20, y1, 30, 0, 11, x2, 21, y2, 31, 0];
const shapesOf = (bytes: Uint8Array) => {
  reader.open(bytes);
  return unpackShapes(reader.draw(""));
};
const sizeOf = ({ left, right, bottom, top }: { left: number; right: number; bottom: number; top: number }) => [right - left, top - bottom].map(Math.round);
const A4: PaperSettings = { paper: "a4", direction: "auto", fit: true, ratio: 1 };

test("reads the lines and circles of a DXF file", () => {
  const shapes = shapesOf(dxf(line(0, 0, 200, 100), [0, "CIRCLE", 8, 0, 62, 5, 10, 100, 20, 50, 30, 0, 40, 30]));
  assert.equal(shapes.empty, false);
  assert.deepEqual(sizeOf(shapes.bounds), [200, 100]);
  assert.deepEqual(shapes.looks.map(({ rgb }) => rgb), [[255, 0, 0], [0, 0, 255]]);
  assert.ok(shapes.steps.includes(STEP.curve));
});

test("draws text with its own font and keeps its words out of messages", () => {
  const shapes = shapesOf(dxf([0, "TEXT", 8, 0, 10, 0, 20, 0, 30, 0, 40, 10, 1, "Hello"]));
  assert.equal(shapes.empty, false);
  assert.ok(shapes.steps.length > 20);
});

/** From the samples of ACadSharp (MIT License, Albert Domenech). */
test("reads a DWG file", async () => {
  const bytes = new Uint8Array(await readFile(new URL("fixtures/small.dwg", import.meta.url)));
  assert.equal(reader.open(bytes).version, "AC1032");
  assert.equal(unpackShapes(reader.draw("")).empty, false);
});

test("finds nothing in a file that is no drawing", () => {
  // The reader keeps whatever it can read. The page says so when that is nothing.
  for (const words of ["just some words", "AC1032 but nothing else"]) {
    assert.equal(shapesOf(new TextEncoder().encode(words)).empty, true);
  }
});

test("a cropped block shows only what is inside the border", async () => {
  // The block is a 7 × 7 square with a circle. It is cropped to the middle, 3 wide.
  const shapes = shapesOf(new Uint8Array(await readFile(new URL("fixtures/cropped.dxf", import.meta.url))));
  assert.equal(shapes.empty, false);
  assert.ok(sizeOf(shapes.bounds)[0] <= 4, `${sizeOf(shapes.bounds)}`);
});

test("fits a drawing on the paper and turns the paper with it", () => {
  const wide = placeOnPaper({ left: -100, right: 100, bottom: -50, top: 50 }, 1, A4);
  assert.deepEqual([wide.width, wide.height], [297, 210]);
  assert.equal(wide.scale, 277 / 200);
  assert.equal(wide.cut, false);
  const upright = placeOnPaper({ left: -100, right: 100, bottom: -50, top: 50 }, 1, { ...A4, direction: "upright" });
  assert.deepEqual([upright.width, upright.height], [210, 297]);
});

test("keeps a scale, and says when the drawing is too large for it", () => {
  // 20 meters, drawn in meters.
  const room = { left: 0, right: 20, bottom: 0, top: 10 };
  const place = placeOnPaper(room, 1000, { ...A4, fit: false, ratio: 100 });
  assert.equal(place.scale * 20, 200);
  assert.equal(place.cut, false);
  assert.equal(placeOnPaper(room, 1000, { ...A4, fit: false, ratio: 50 }).cut, true);
  assert.equal(ratioThatFits(room, 1000, A4), 100);
});

test("a picture has the pixels of its paper, and says how large to print it", () => {
  assert.deepEqual(pixelsFor({ width: 297, height: 210 }, 300), { width: 3508, height: 2480 });
  const jpg = withDensity(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xd9]), 300);
  const at = jpg.findIndex((_, index) => jpg[index] === 0x4a && jpg[index + 1] === 0x46);
  assert.deepEqual([...jpg.slice(at + 7, at + 12)], [1, 1, 44, 1, 44]);
});

test("white lines turn black on paper, and black only keeps areas lighter than lines", () => {
  const look = (rgb: [number, number, number], contrast = false) => ({ rgb, contrast, opacity: 1, millimeters: 0 });
  assert.deepEqual(inkOf(look([255, 255, 255], true), PAINT.stroke, false), [0, 0, 0]);
  assert.deepEqual(inkOf(look([255, 0, 0]), PAINT.stroke, false), [1, 0, 0]);
  assert.deepEqual(inkOf(look([255, 0, 0]), PAINT.stroke, true), [0, 0, 0]);
  assert.ok(inkOf(look([255, 0, 0]), PAINT.area, true)[0] > 0.4);
});

test("makes a PDF with one page of the right size for each sheet", async () => {
  const shapes = shapesOf(dxf(line(0, 0, 200, 100)));
  const pages = (["a4", "a3"] as const).map((paper) => ({ shapes, place: placeOnPaper(shapes.bounds, 1, { ...A4, paper }) }));
  assert.ok(lineWidth(0, pages[0].place) > 0);
  const pdf = await PDFDocument.load(await sheetsToPdf(pages, false, "Plan"));
  assert.deepEqual(pdf.getPages().map((page) => [page.getWidth(), page.getHeight()].map((points) => Math.round((points / 72) * 25.4))), [[297, 210], [420, 297]]);
});

/** A page without a left border, like many title blocks: a frame line above and below, one on the right, and things inside. */
const pageAt = (x: number, color: number) => [
  line(x, 0, x + 420, 0, color), line(x, 297, x + 420, 297, color), line(x + 420, 0, x + 420, 297, color), line(x + 370, 0, x + 370, 297, color),
  ...Array.from({ length: 15 }, (_, index) => line(x + 370, index * 18, x + 420, index * 18, color)),
  line(x + 100, 150, x + 200, 150, color),
];

test("finds the pages that stand side by side, and cuts one out", () => {
  const shapes = shapesOf(dxf(...pageAt(0, 1), ...pageAt(500, 3), ...pageAt(1010, 5)));
  const pages = findPages(shapes);
  assert.deepEqual(pages.map(sizeOf), [[420, 297], [420, 297], [420, 297]]);
  assert.deepEqual(pages.map(({ left }) => Math.round(left - pages[0].left)), [0, 500, 1010]);
  const second = cutPage(shapes, pages[1]);
  assert.deepEqual(sizeOf(second.bounds), [420, 297]);
  assert.ok(second.steps.length > 0 && second.steps.length < shapes.steps.length / 2);
});

test("leaves a single drawing in one piece", () => {
  assert.deepEqual(findPages(shapesOf(dxf(...pageAt(0, 1)))), []);
  assert.deepEqual(findPages(shapesOf(dxf(line(0, 0, 200, 100), line(900, 0, 1000, 80)))), []);
});

test("lines get thinner with their page", () => {
  const all = { left: 0, right: 3950, bottom: 0, top: 297 };
  const one = { left: 0, right: 420, bottom: 0, top: 297 };
  const lines = { page: longSide(one), sheet: true };
  const together = placeOnPaper(all, 1, A4, lines).weight;
  const alone = placeOnPaper(one, 1, A4, lines).weight;
  assert.ok(alone > 0.5 && alone < 1);
  assert.ok(together < alone / 5);
});
