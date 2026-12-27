import assert from "node:assert/strict";
import { test } from "node:test";
import { deflateSync } from "node:zlib";
import { PDFDocument, PDFName, PDFNumber, PDFRawStream, type PDFRef } from "pdf-lib";
import { shrinkPictures, undoPngRows, withoutCameraDetails, type StoredPicture } from "../app/lib/pdf/shrink.ts";

const small = { width: 1, height: 1, bytes: Uint8Array.of(0xff, 0xd8, 0xff, 0xd9) };

function addPicture(doc: PDFDocument, contents: Uint8Array, extra: Record<string, unknown> = {}): PDFRef {
  const dict = doc.context.obj({
    Type: "XObject", Subtype: "Image", Width: 2, Height: 2, BitsPerComponent: 8, ColorSpace: "DeviceRGB", Filter: "FlateDecode", ...extra,
  } as Parameters<typeof doc.context.obj>[0]);
  return doc.context.register(PDFRawStream.of(dict as never, contents));
}
const pictureAt = (doc: PDFDocument, ref: PDFRef) => doc.context.lookup(ref) as PDFRawStream;

test("pictures are stored again as lighter JPEGs", async () => {
  const doc = await PDFDocument.create();
  const pixels = Uint8Array.from({ length: 12 }, (_, i) => i * 7);
  const ref = addPicture(doc, deflateSync(pixels));
  const seen: StoredPicture[] = [];
  const result = await shrinkPictures(doc, { redraw: async (picture) => { seen.push(picture); return small; } });
  assert.deepEqual(result, { pictures: 1, leftAlone: 0 });
  assert.equal(seen[0].kind, "pixels");
  assert.deepEqual([...(seen[0] as { pixels: Uint8Array }).pixels], [...pixels]);
  const { dict, contents } = pictureAt(doc, ref);
  assert.equal(contents, small.bytes);
  assert.equal(dict.get(PDFName.of("Filter")), PDFName.of("DCTDecode"));
  assert.equal(dict.lookup(PDFName.of("Width"), PDFNumber).asNumber(), 1);
});

test("a picture that would get larger stays as it is, unless it has to change", async () => {
  const doc = await PDFDocument.create();
  const contents = deflateSync(new Uint8Array(12));
  const ref = addPicture(doc, contents);
  const redraw = async () => ({ ...small, bytes: new Uint8Array(500) });
  await shrinkPictures(doc, { redraw });
  assert.equal(pictureAt(doc, ref).contents, contents);
  await shrinkPictures(doc, { redraw, always: true });
  assert.equal(pictureAt(doc, ref).contents.length, 500);
});

test("masks and unusual pictures are left alone", async () => {
  const doc = await PDFDocument.create();
  const mask = addPicture(doc, deflateSync(new Uint8Array(4)), { ColorSpace: "DeviceGray" });
  addPicture(doc, deflateSync(new Uint8Array(12)), { SMask: mask });
  addPicture(doc, new Uint8Array(900), { ColorSpace: "DeviceCMYK", Filter: "DCTDecode" });
  addPicture(doc, new Uint8Array(900), { Filter: "JPXDecode" });
  let redrawn = 0;
  const result = await shrinkPictures(doc, { always: true, redraw: async () => { redrawn++; return small; } });
  assert.deepEqual(result, { pictures: 3, leftAlone: 2 });
  assert.equal(redrawn, 1);
  assert.equal(pictureAt(doc, mask).dict.get(PDFName.of("ColorSpace")), PDFName.of("DeviceGray"));
});

test("rows stored as differences get their real values back", () => {
  // Left, up, average and Paeth, one row each, for a gray picture three pixels wide.
  const data = Uint8Array.of(1, 10, 5, 5, 2, 1, 1, 1, 3, 5, 5, 5, 4, 1, 1, 1);
  assert.deepEqual([...undoPngRows(data, 3, 1)], [10, 15, 20, 11, 16, 21, 10, 18, 24, 11, 19, 25]);
});

test("camera details are taken out of a JPEG", () => {
  const jpeg = Uint8Array.of(0xff, 0xd8, 0xff, 0xe1, 0, 4, 9, 9, 0xff, 0xdb, 0, 3, 7, 0xff, 0xda, 1, 2, 3);
  assert.deepEqual([...withoutCameraDetails(jpeg)], [0xff, 0xd8, 0xff, 0xdb, 0, 3, 7, 0xff, 0xda, 1, 2, 3]);
});

test("a JPEG that is packed once more is still found", async () => {
  const doc = await PDFDocument.create();
  addPicture(doc, deflateSync(small.bytes), { Filter: ["FlateDecode", "DCTDecode"] });
  let seen: StoredPicture | undefined;
  await shrinkPictures(doc, { redraw: async (picture) => { seen = picture; return small; } });
  assert.deepEqual(seen, { kind: "jpeg", width: 2, height: 2, bytes: small.bytes });
});
