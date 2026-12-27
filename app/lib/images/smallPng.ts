const SHADES = 32;

type Bucket = { index: number; count: number; color: [r: number, g: number, b: number, a: number] };

/** Groups the colors of a picture into a few that stand for all. Gives those colors, and one of them for each pixel. */
export function reduceColors(data: Uint8ClampedArray | Uint8Array, most: number) {
  // Colors that differ by a hair count as one, which keeps this fast. See-through pixels are all the same.
  const slots = new Int32Array(SHADES ** 3 * 8).fill(-1);
  const buckets: Bucket[] = [];
  const bucketOf = new Uint32Array(data.length / 4);
  for (let pixel = 0; pixel < bucketOf.length; pixel++) {
    const at = pixel * 4;
    const alpha = data[at + 3];
    const [r, g, b] = alpha === 0 ? [0, 0, 0] : [data[at], data[at + 1], data[at + 2]];
    const slot = (((r >> 3) * SHADES + (g >> 3)) * SHADES + (b >> 3)) * 8 + (alpha >> 5);
    if (slots[slot] < 0) {
      slots[slot] = buckets.length;
      buckets.push({ index: buckets.length, count: 0, color: [0, 0, 0, 0] });
    }
    const bucket = buckets[slots[slot]];
    bucket.count++;
    bucket.color[0] += r;
    bucket.color[1] += g;
    bucket.color[2] += b;
    bucket.color[3] += alpha;
    bucketOf[pixel] = bucket.index;
  }
  for (const { color, count } of buckets) for (let i = 0; i < 4; i++) color[i] /= count;

  // The group with the widest spread of colors is split in two until there are enough.
  const spread = (group: Bucket[]) => {
    let widest = { channel: 0, score: 0 };
    let pixels = 0;
    for (const bucket of group) pixels += bucket.count;
    for (let channel = 0; channel < 4; channel++) {
      let [low, high] = [255, 0];
      for (const { color } of group) [low, high] = [Math.min(low, color[channel]), Math.max(high, color[channel])];
      const score = (high - low) * Math.sqrt(pixels);
      if (score > widest.score) widest = { channel, score };
    }
    return { group, pixels, ...widest };
  };
  const groups = [spread(buckets)];
  while (groups.length < most) {
    let next = 0;
    groups.forEach((group, index) => { if (group.score > groups[next].score) next = index; });
    const { group, channel, pixels, score } = groups[next];
    if (score === 0) break;
    group.sort((a, b) => a.color[channel] - b.color[channel]);
    let before = 0;
    let split = 0;
    while (split < group.length - 1 && (split === 0 || before < pixels / 2)) before += group[split++].count;
    groups.splice(next, 1, spread(group.slice(0, split)), spread(group.slice(split)));
  }

  const colorOf = new Uint8Array(buckets.length);
  const colors = groups.map(({ group, pixels }, index) => {
    const sum = [0, 0, 0, 0];
    for (const bucket of group) {
      colorOf[bucket.index] = index;
      bucket.color.forEach((value, channel) => { sum[channel] += value * bucket.count; });
    }
    return sum.map((value) => Math.round(value / pixels));
  });
  return { colors, pixels: Uint8Array.from(bucketOf, (bucket) => colorOf[bucket]) };
}

const CRC = Uint32Array.from({ length: 256 }, (_, start) => {
  let value = start;
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  return value;
});

export function crc32(bytes: Uint8Array) {
  let value = 0xffffffff;
  for (const byte of bytes) value = CRC[(value ^ byte) & 255] ^ (value >>> 8);
  return (value ^ 0xffffffff) >>> 0;
}

export function pngChunk(name: string, data: Uint8Array) {
  const chunk = new Uint8Array(data.length + 12);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) chunk[4 + i] = name.charCodeAt(i);
  chunk.set(data, 8);
  view.setUint32(data.length + 8, crc32(chunk.subarray(4, data.length + 8)));
  return chunk;
}

export const PNG_START = Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10);

/** Writes a PNG with at most 256 colors, which is often a third of the size of a full one. */
export async function smallPng({ data, width, height }: { data: Uint8ClampedArray | Uint8Array; width: number; height: number }, most: number) {
  const { colors, pixels } = reduceColors(data, most);
  const depth = colors.length <= 2 ? 1 : colors.length <= 4 ? 2 : colors.length <= 16 ? 4 : 8;
  const rowBytes = Math.ceil((width * depth) / 8);
  const rows = new Uint8Array((rowBytes + 1) * height);
  for (let y = 0; y < height; y++) {
    const start = y * (rowBytes + 1) + 1;
    for (let x = 0; x < width; x++) {
      const bit = x * depth;
      rows[start + (bit >> 3)] |= pixels[y * width + x] << (8 - depth - (bit & 7));
    }
  }
  const packed = new Uint8Array(await new Response(new Blob([rows]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  header.set([depth, 3], 8);
  return new Blob([
    PNG_START, pngChunk("IHDR", header), pngChunk("PLTE", Uint8Array.from(colors.flatMap((color) => color.slice(0, 3)))),
    pngChunk("tRNS", Uint8Array.from(colors, (color) => color[3])), pngChunk("IDAT", packed), pngChunk("IEND", new Uint8Array()),
  ], { type: "image/png" });
}
