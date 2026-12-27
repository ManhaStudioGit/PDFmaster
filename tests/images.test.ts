import assert from "node:assert/strict";
import { test } from "node:test";
import { PDFDocument } from "pdf-lib";
import { addImagePage, readOrientation } from "../app/lib/pdf/images.ts";
import { dataUrlToBytes } from "../app/lib/pdf/edit.ts";
import { PNG } from "./helpers.ts";

function jpegHeader(orientation: number, little: boolean) {
  const view = new DataView(new ArrayBuffer(40));
  view.setUint16(0, 0xffd8);
  view.setUint16(2, 0xffe1);
  view.setUint16(4, 34);
  view.setUint32(6, 0x45786966);
  view.setUint16(12, little ? 0x4949 : 0x4d4d);
  view.setUint16(14, 42, little);
  view.setUint32(16, 8, little);
  view.setUint16(20, 1, little);
  view.setUint16(22, 0x0112, little);
  view.setUint16(24, 3, little);
  view.setUint32(26, 1, little);
  view.setUint16(30, orientation, little);
  return new Uint8Array(view.buffer);
}

test("the photo orientation is read in both byte orders", () => {
  assert.equal(readOrientation(jpegHeader(6, true)), 6);
  assert.equal(readOrientation(jpegHeader(8, false)), 8);
  assert.equal(readOrientation(jpegHeader(99, true)), 1);
  assert.equal(readOrientation(dataUrlToBytes(PNG)), 1);
});

test("Fit to image has no border", async () => {
  const doc = await PDFDocument.create();
  await addImagePage(doc, dataUrlToBytes(PNG), { pageSize: "fit", orientation: "portrait", margin: 36 });
  assert.deepEqual(doc.getPage(0).getSize(), { width: 2, height: 1 });
});
