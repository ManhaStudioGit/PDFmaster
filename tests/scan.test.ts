import assert from "node:assert/strict";
import { test } from "node:test";
import { FULL, cleanPaper, findPaper, flatSize, straighten } from "../app/lib/scan/paper.ts";

function picture(width: number, height: number, colorAt: (x: number, y: number) => number) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) data.set([colorAt(x, y), colorAt(x, y), colorAt(x, y), 255], (y * width + x) * 4);
  return { data, width, height };
}

test("a sheet on a dark table is found", () => {
  const corners = findPaper(picture(100, 100, (x, y) => (x >= 20 && x < 80 && y >= 10 && y < 90 ? 220 : 40)));
  assert.deepEqual(corners, [{ x: 0.2, y: 0.1 }, { x: 0.8, y: 0.1 }, { x: 0.8, y: 0.9 }, { x: 0.2, y: 0.9 }]);
  assert.deepEqual(flatSize(corners, { width: 1000, height: 1000 }), { width: 600, height: 800 });
});

test("without a clear sheet the whole picture is used", () => {
  assert.equal(findPaper(picture(60, 60, (x, y) => (x + y < 14 ? 250 : 30))), FULL);
});

test("a slanted sheet becomes flat", () => {
  // The dark half of the sheet lies left of its slanted middle line.
  const source = picture(200, 100, (x, y) => (x < 50 + y / 2 ? 0 : 255));
  const flat = straighten(source, [{ x: 0.1, y: 0 }, { x: 0.4, y: 0 }, { x: 0.65, y: 1 }, { x: 0.35, y: 1 }], { width: 60, height: 100 });
  const at = (x: number, y: number) => flat.data[(y * 60 + x) * 4];
  for (const y of [5, 50, 95]) assert.deepEqual([at(25, y), at(35, y)], [0, 255]);
});

test("a shadow on the paper goes, the ink stays", () => {
  const page = picture(400, 400, (x, y) => ((x % 40 < 4 && y % 40 < 20 ? 0.2 : 1) * (240 - x / 4)));
  cleanPaper(page, "gray");
  const at = (x: number, y: number) => page.data[(y * 400 + x) * 4];
  assert.ok(at(20, 30) > 245 && at(380, 30) > 245);
  assert.ok(at(1, 10) < 60 && at(361, 10) < 60);
});

test("a sheet that is nearly A4 becomes A4", () => {
  const size = flatSize([{ x: 0.1, y: 0.1 }, { x: 0.9, y: 0.1 }, { x: 0.9, y: 0.9 }, { x: 0.1, y: 0.9 }], { width: 1000, height: 1250 }, 297 / 210);
  assert.deepEqual(size, { width: 800, height: 1131 });
});
