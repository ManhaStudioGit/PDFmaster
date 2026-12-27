import assert from "node:assert/strict";
import { test } from "node:test";
import { PDFDocument } from "pdf-lib";
import { writeNewEnd } from "../app/lib/pdf/rescue.ts";

async function sample() {
  const doc = await PDFDocument.create();
  for (const width of [200, 300]) doc.addPage([width, 400]).drawText("Hello");
  return doc.save({ useObjectStreams: false });
}

test("a file that was cut off gets a new end", async () => {
  const bytes = await sample();
  const text = Buffer.from(bytes).toString("latin1");
  for (const end of [text.lastIndexOf("xref\n0"), text.length - 40]) {
    const doc = await PDFDocument.load(writeNewEnd(bytes.subarray(0, end))!, { throwOnInvalidObject: false });
    assert.deepEqual(doc.getPages().map((page) => page.getWidth()), [200, 300]);
  }
});

test("pages are found without their list", async () => {
  const text = Buffer.from(await sample()).toString("latin1").replace("/Type /Catalog", "/Type /Catalxx").replace("/Type /Pages", "/Type /Pagxs");
  const doc = await PDFDocument.load(writeNewEnd(Buffer.from(text.slice(0, text.lastIndexOf("xref\n0")), "latin1"))!, { throwOnInvalidObject: false });
  assert.equal(doc.getPageCount(), 2);
});

test("a file without pages stays as it is", () => {
  assert.equal(writeNewEnd(Buffer.from("not a PDF")), null);
});
