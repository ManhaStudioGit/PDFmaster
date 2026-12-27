import assert from "node:assert/strict";
import { test } from "node:test";
import { inflateSync } from "node:zlib";
import { clearBackground, edgeColor } from "../app/lib/images/background.ts";
import { readExif, removeDetails } from "../app/lib/images/metadata.ts";
import { fitBytes, placeIn, sizeFor } from "../app/lib/images/sizes.ts";
import { PNG_START, crc32, pngChunk, reduceColors, smallPng } from "../app/lib/images/smallPng.ts";

const join = (...parts: Uint8Array[]) => new Uint8Array(Buffer.concat(parts));
const letters = (text: string) => Uint8Array.from(text, (letter) => letter.charCodeAt(0));

/** A camera's details: model, the right way up, and a place. */
function exif(turn: number) {
  const bytes = new Uint8Array(200);
  const view = new DataView(bytes.buffer);
  bytes.set(letters("II"));
  view.setUint16(2, 42, true);
  view.setUint32(4, 8, true);
  const entry = (at: number, tag: number, type: number, count: number, value: number) => {
    view.setUint16(at, tag, true);
    view.setUint16(at + 2, type, true);
    view.setUint32(at + 4, count, true);
    view.setUint32(at + 8, value, true);
  };
  view.setUint16(8, 3, true);
  entry(10, 0x0110, 2, 8, 60);
  entry(22, 0x0112, 3, 1, turn);
  entry(34, 0x8825, 4, 1, 80);
  bytes.set(letters("Phone 9\0"), 60);
  view.setUint16(80, 4, true);
  entry(82, 1, 2, 2, "S".charCodeAt(0));
  entry(94, 2, 5, 3, 140);
  entry(106, 3, 2, 2, "E".charCodeAt(0));
  entry(118, 4, 5, 3, 164);
  [[23, 1], [30, 1], [0, 1], [90, 1], [15, 1], [0, 1]].forEach(([top, bottom], index) => {
    view.setUint32(140 + index * 8, top, true);
    view.setUint32(144 + index * 8, bottom, true);
  });
  return bytes;
}

const segment = (marker: number, data: Uint8Array) => join(Uint8Array.of(0xff, marker, (data.length + 2) >> 8, (data.length + 2) & 255), data);

test("a photo's details are read", () => {
  const { camera, orientation, place } = readExif(exif(6));
  assert.deepEqual([camera, orientation, place], ["Phone 9", 6, [-23.5, 90.25]]);
});

test("a JPG loses its details but not its colors, turn or picture", () => {
  const color = segment(0xe2, letters("ICC_PROFILE\0colors"));
  const table = segment(0xdb, Uint8Array.of(1, 2, 3));
  const scan = Uint8Array.of(0xff, 0xda, 0, 2, 9, 9, 0xff, 0, 9, 0xff, 0xd9);
  const photo = join(Uint8Array.of(0xff, 0xd8), segment(0xe1, join(letters("Exif\0\0"), exif(6))), color, segment(0xfe, letters("secret")), table, scan, letters("second picture"));
  const { parts, details } = removeDetails(photo);
  const cleaned = join(...parts);
  const text = Buffer.from(cleaned).toString("latin1");
  assert.ok(!text.includes("Phone") && !text.includes("secret") && !text.includes("second"));
  assert.ok(text.endsWith(Buffer.from(join(color, table, scan)).toString("latin1")));
  assert.equal(details.camera, "Phone 9");
  const again = removeDetails(cleaned);
  assert.equal((again.details as { orientation?: number }).orientation, 6);
  assert.equal(again.details.size, 0);
});

test("a PNG and a WebP lose their details", () => {
  const png = join(PNG_START, pngChunk("IHDR", new Uint8Array(13)), pngChunk("tEXt", letters("Author\0Someone")), pngChunk("IDAT", Uint8Array.of(1)), pngChunk("IEND", new Uint8Array()));
  const cleaned = removeDetails(png);
  assert.equal(cleaned.details.author, "Someone");
  assert.ok(!Buffer.from(join(...cleaned.parts)).includes("Someone"));

  const chunk = (name: string, data: Uint8Array) => join(letters(name), Uint8Array.of(data.length, 0, 0, 0), data);
  const body = join(letters("WEBP"), chunk("VP8X", Uint8Array.of(0b101100, 0, 0, 0, 1, 0, 0, 1, 0, 0)), chunk("VP8 ", Uint8Array.of(1, 2)), chunk("EXIF", exif(1)), chunk("XMP ", letters("me")));
  const webp = join(letters("RIFF"), Uint8Array.of(body.length & 255, body.length >> 8, 0, 0), body);
  const small = join(...removeDetails(webp).parts);
  assert.equal(new DataView(small.buffer).getUint32(4, true), small.length - 8);
  assert.equal(small[20], 0b100000);
  assert.ok(!Buffer.from(small).includes("EXIF"));
});

test("a PNG with few colors holds the same picture", async () => {
  const data = new Uint8ClampedArray([255, 0, 0, 255, 0, 0, 255, 255, 9, 9, 9, 0, 255, 0, 0, 255, 255, 0, 0, 255, 0, 0, 255, 255]);
  const { colors, pixels } = reduceColors(data, 8);
  assert.deepEqual([...pixels].map((index) => colors[index]), [[255, 0, 0, 255], [0, 0, 255, 255], [0, 0, 0, 0], [255, 0, 0, 255], [255, 0, 0, 255], [0, 0, 255, 255]]);
  const file = Buffer.from(await (await smallPng({ data, width: 3, height: 2 }, 8)).arrayBuffer());
  const packed = file.subarray(file.indexOf("IDAT") + 4, file.length - 16);
  assert.equal(inflateSync(packed).length, 4);
  assert.equal(crc32(Buffer.from("123456789")), 0xcbf43926);
});

test("many colors are reduced to the wanted number", () => {
  const data = new Uint8ClampedArray(4000).map((_, index) => (index % 4 === 3 ? 255 : (index * 37) % 256));
  assert.equal(reduceColors(data, 16).colors.length, 16);
});

test("new sizes keep the shape, cut it or add edges", () => {
  const photo = { width: 4000, height: 3000 };
  assert.deepEqual(sizeFor(photo, { mode: "pixels", linked: true, side: "width", length: 1200 }), { width: 1200, height: 900 });
  assert.deepEqual(sizeFor(photo, { mode: "percent", percent: 25 }), { width: 1000, height: 750 });
  assert.deepEqual(placeIn(photo, { width: 1000, height: 1000 }, "cut").part, { x: 500, y: 0, width: 3000, height: 3000 });
  assert.deepEqual(placeIn(photo, { width: 1000, height: 1000 }, "edges").place, { x: 0, y: 125, width: 1000, height: 750 });
});

test("a file gets as close to the wanted size as it can", async () => {
  const encode = async (scale: number, quality: number) => new Blob([new Uint8Array(Math.round(100000 * scale * scale * quality))]);
  const large = await fitBytes(80000, encode, true);
  assert.ok(large.size <= 80000 && large.size > 75000);
  assert.ok((await fitBytes(20000, encode, true)).size <= 20000);
});

test("a plain background is cleared, but not the same color inside", () => {
  const [w, r] = [[250, 250, 250, 255], [200, 0, 0, 255]];
  const picture = () => ({ width: 5, height: 5, data: new Uint8ClampedArray([w, w, w, w, w, w, r, r, r, w, w, r, w, r, w, w, r, r, r, w, w, w, w, w, w].flat()) });
  const alphaAt = (pixels: ReturnType<typeof picture>, x: number, y: number) => pixels.data[(y * 5 + x) * 4 + 3];
  const outside = picture();
  assert.deepEqual(edgeColor(outside), [250, 250, 250]);
  clearBackground(outside, [250, 250, 250], 10, false);
  assert.deepEqual([alphaAt(outside, 0, 0), alphaAt(outside, 1, 1), alphaAt(outside, 2, 2)], [0, 255, 255]);
  const everywhere = picture();
  clearBackground(everywhere, [250, 250, 250], 10, true);
  assert.equal(alphaAt(everywhere, 2, 2), 0);
});
