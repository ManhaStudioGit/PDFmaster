import assert from "node:assert/strict";
import { test } from "node:test";
import { StandardFonts, PDFDocument } from "pdf-lib";
import { boxFromPoints, getPageView, placeBox } from "../app/lib/pdf/geometry.ts";
import { addPageNumbers, addSignatures, addWatermark } from "../app/lib/pdf/stamps.ts";
import { dataUrlToBytes } from "../app/lib/pdf/edit.ts";
import { PNG, makePdf, near, readText, reload } from "./helpers.ts";

test("a redaction box is the same whichever way it is dragged", () => {
  const expected = { x: 10, y: 20, width: 90, height: 40 };
  assert.deepEqual(boxFromPoints({ x: 10, y: 20 }, { x: 100, y: 60 }), expected);
  assert.deepEqual(boxFromPoints({ x: 100, y: 60 }, { x: 10, y: 20 }), expected);
  assert.deepEqual(boxFromPoints({ x: 100, y: 20 }, { x: 10, y: 60 }), expected);
});

for (const rotation of [0, 90, 180, 270]) {
  test(`watermark is centered at the chosen angle on pages rotated ${rotation}`, async () => {
    const doc = await reload(await makePdf({ rotation }));
    const font = await (await PDFDocument.create()).embedFont(StandardFonts.HelveticaBold);
    const saved = await addWatermark(doc, {
      text: "DRAFT", size: 50, opacity: 0.3, radians: -Math.PI / 4, center: { x: 0.5, y: 0.25 },
    });
    const sideways = rotation % 180 !== 0;
    const center = { x: (sideways ? 800 : 600) * 0.5, y: (sideways ? 600 : 800) * 0.25 };
    for (const page of await readText(saved)) {
      const mark = page.find((item) => item.text === "DRAFT")!;
      assert.equal(mark.angle, -45);
      assert.ok(near(mark.size, 50));
      // From the baseline start, half the width along the text and a third of a line up is the middle.
      const half = font.widthOfTextAtSize("DRAFT", 50) / 2;
      const up = 50 * (0.93 - 0.6);
      const diagonal = Math.SQRT1_2;
      assert.ok(near(mark.x + diagonal * half - diagonal * up, center.x), `x ${mark.x}`);
      assert.ok(near(mark.y - diagonal * half - diagonal * up, center.y), `y ${mark.y}`);
    }
  });

  test(`page numbers are upright and in place on pages rotated ${rotation}`, async () => {
    const doc = await reload(await makePdf({ rotation }));
    const saved = await addPageNumbers(doc, { format: "x_of_y", size: 12, startPage: 2, center: { x: 0.5, y: 0.95 } });
    const pages = await readText(saved);
    assert.ok(!pages[0].some((item) => item.text.includes(" of ")));
    const number = pages[2].find((item) => item.text === "3 of 3")!;
    const height = rotation % 180 ? 600 : 800;
    assert.equal(number.angle, 0);
    assert.ok(near(number.y, height * 0.95 + 12 * (0.93 - 0.6)));
  });

  test(`a turned box keeps its center on pages rotated ${rotation}`, async () => {
    const view = getPageView((await makePdf({ rotation })).getPage(0));
    const box = { x: 100, y: 150, width: 180, height: 60 };
    const placed = placeBox(view, box, 0.5);
    const angle = (placed.rotate.angle * Math.PI) / 180;
    const center = {
      x: placed.x + (Math.cos(angle) * 180 - Math.sin(angle) * 60) / 2,
      y: placed.y + (Math.sin(angle) * 180 + Math.cos(angle) * 60) / 2,
    };
    const expected = view.toPdf({ x: 190, y: 180 });
    assert.ok(near(center.x, expected.x, 0.01) && near(center.y, expected.y, 0.01));
  });
}

test("a cropped page uses the visible area", async () => {
  const doc = await makePdf({ pages: 1 });
  doc.getPage(0).setCropBox(100, 200, 300, 400);
  const saved = await addPageNumbers(await reload(doc), { format: "number", size: 10, startPage: 1, center: { x: 0.5, y: 0.5 } });
  const number = (await readText(saved))[0].find((item) => item.text === "1")!;
  assert.ok(near(number.x, 150, 3) && near(number.y, 203.3));
});

test("signatures are saved on the right page", async () => {
  const doc = await reload(await makePdf());
  const image = dataUrlToBytes(PNG);
  const saved = await PDFDocument.load(await addSignatures(doc, [
    { pageIndex: 1, x: 10, y: 10, width: 100, height: 50, rotation: 0.3, image },
    { pageIndex: 1, x: 10, y: 90, width: 100, height: 50, rotation: 0, image },
  ]));
  const pictures = saved.getPages().map((page) => page.node.Resources()?.toString().includes("Image") ?? false);
  assert.deepEqual(pictures, [false, true, false]);
});
