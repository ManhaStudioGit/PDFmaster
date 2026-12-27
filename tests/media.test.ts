import assert from "node:assert/strict";
import { test } from "node:test";
import { clock, readClock, videoSize } from "../app/lib/media/formats.ts";
import { planShrink } from "../app/lib/media/videoQuality.ts";
import { gifWriter, packPixels } from "../app/lib/media/gif.ts";

/** Reads what `packPixels` wrote. */
function unpack(bytes: number[], depth: number) {
  const clear = 1 << depth;
  let [size, held, bits] = [depth + 1, 0, 0];
  let table: number[][] = [];
  const reset = () => { table = Array.from({ length: clear + 2 }, (_, index) => [index]); size = depth + 1; };
  const out: number[] = [];
  let before: number[] | null = null;
  for (const byte of bytes) {
    held |= byte << bits;
    bits += 8;
    while (bits >= size) {
      const code = held & ((1 << size) - 1);
      held >>>= size;
      bits -= size;
      if (code === clear) { reset(); before = null; continue; }
      if (code === clear + 1) return out;
      const entry: number[] = table[code] ?? [...before!, before![0]];
      out.push(...entry);
      if (before && table.length < 4096) table.push([...before, entry[0]]);
      if (table.length === 1 << size && size < 12) size++;
      before = entry;
    }
  }
  return out;
}

test("packed pixels can be read again", () => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647);
  for (const depth of [2, 5, 8]) {
    const pixels = Uint8Array.from({ length: 40000 }, (_, index) => (index % 900 < 500 ? random() % (1 << depth) : 1));
    assert.deepEqual(unpack(packPixels(pixels, depth), depth), [...pixels]);
  }
});

test("frames keep their speed and size", async () => {
  const gif = gifWriter(2, 1);
  for (let index = 0; index < 3; index++) gif.add({ data: Uint8ClampedArray.of(index * 80, 0, 0, 255, 9, 9, 9, 255), duration: 1 / 15 });
  const bytes = new Uint8Array(await gif.finish().arrayBuffer());
  assert.deepEqual([...bytes.subarray(6, 10)], [2, 0, 1, 0]);
  assert.equal(bytes.at(-1), 0x3b);
  const delays = [...bytes].flatMap((byte, at) => (byte === 0x21 && bytes[at + 1] === 0xf9 ? [bytes[at + 4]] : []));
  assert.deepEqual(delays, [7, 6, 7]);
});

test("times are written and read", () => {
  assert.deepEqual([clock(72.4), clock(72.44, true), clock(3725), clock(59.96, true)], ["1:12", "1:12.4", "1:02:05", "1:00.0"]);
  assert.deepEqual(["1:12.4", "72,5", "1:02:05", "abc"].map(readClock), [72.4, 72.5, 3725, null]);
});

test("videos get an even size", () => {
  assert.deepEqual(videoSize({ width: 1920, height: 1080 }, 720), { width: 1280, height: 720 });
  assert.deepEqual(videoSize({ width: 639, height: 361 }, 1080), { width: 640, height: 362 });
});

test("A smaller video keeps enough bits for its size", () => {
  const phone = { size: 100e6, duration: 60, width: 1920, height: 1080, hasSound: true };
  const [light, strong] = [planShrink(phone, "light", null), planShrink(phone, "strong", null)];
  assert.equal(light.height, 1080);
  assert.ok(strong.expected < light.expected && light.expected < 65e6);
  // A long, light video needs fewer pixels.
  const talk = planShrink({ size: 30e6, duration: 600, width: 1920, height: 1080, hasSound: true }, "medium", null);
  assert.ok(talk.height < 1080 && talk.expected < 15e6);
  assert.equal(planShrink(phone, "strong", 480).height, 480);
  assert.equal(planShrink(phone, "strong", Infinity).height, 1080);
});
