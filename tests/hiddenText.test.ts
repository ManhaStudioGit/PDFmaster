import assert from "node:assert/strict";
import { test } from "node:test";
import { PDFDocument, degrees } from "pdf-lib";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { addEmptyFont, addHiddenText } from "../app/lib/pdf/hiddenText.ts";

test("hidden text can be read, in any language and on turned pages", async () => {
  const words = [
    { text: "Hello", box: { x: 50, y: 40, width: 60, height: 12 }, baseline: 50 },
    { text: "বাংলা", box: { x: 120, y: 40, width: 40, height: 12 }, baseline: 50 },
  ];
  for (const turn of [0, 90, 180, 270]) {
    const doc = await PDFDocument.create();
    const page = doc.addPage([400, 600]);
    page.setRotation(degrees(turn));
    addHiddenText(page, addEmptyFont(doc), words);
    const pdf = await pdfjs.getDocument({ data: await doc.save(), verbosity: 0 }).promise;
    const shown = await pdf.getPage(1);
    const { items } = await shown.getTextContent();
    const viewport = shown.getViewport({ scale: 1 });
    const found = items.flatMap((item) => ("str" in item && item.str.trim() ? [{ text: item.str.trim(), at: viewport.convertToViewportPoint(item.transform[4], item.transform[5]).map(Math.round) }] : []));
    assert.equal(found.map((item) => item.text).join(" "), "Hello বাংলা");
    assert.deepEqual(found[0].at, [50, 50]);
    await pdf.loadingTask.destroy();
  }
});
