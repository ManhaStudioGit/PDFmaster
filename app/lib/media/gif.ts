import { reduceColors } from "../images/smallPng.ts";

/** Packs the pixels of a frame the way GIF files store them, by the method of Lempel, Ziv and Welch. */
export function packPixels(pixels: Uint8Array, depth: number) {
  const clear = 1 << depth;
  const bytes: number[] = [];
  let [held, bits] = [0, 0];
  let size = depth + 1;
  const write = (code: number) => {
    held |= code << bits;
    bits += size;
    while (bits >= 8) {
      bytes.push(held & 255);
      held >>>= 8;
      bits -= 8;
    }
  };
  let known = new Map<number, number>();
  let next = clear + 2;
  write(clear);
  let current = pixels[0];
  for (let index = 1; index < pixels.length; index++) {
    const pixel = pixels[index];
    const longer = known.get((current << 8) | pixel);
    if (longer !== undefined) {
      current = longer;
      continue;
    }
    write(current);
    if (next < 4096) {
      known.set((current << 8) | pixel, next);
      if (next === 1 << size) size++;
      next++;
    } else {
      write(clear);
      known = new Map();
      next = clear + 2;
      size = depth + 1;
    }
    current = pixel;
  }
  write(current);
  write(clear + 1);
  if (bits > 0) bytes.push(held & 255);
  return bytes;
}

type Frame = { data: Uint8ClampedArray; /** In seconds. */ duration: number };

/** Writes a moving picture that starts again when it is over. Call `add` for each frame, then `finish`. */
export function gifWriter(width: number, height: number, mostColors = 256) {
  const parts: BlobPart[] = [];
  const short = (value: number) => [value & 255, value >> 8];
  const letters = (text: string) => [...text].map((letter) => letter.charCodeAt(0));
  parts.push(Uint8Array.from([
    ...letters("GIF89a"), ...short(width), ...short(height), 0x70, 0, 0,
    0x21, 0xff, 11, ...letters("NETSCAPE2.0"), 3, 1, 0, 0, 0,
  ]));
  let before: Uint8ClampedArray | null = null;
  /** Rounding errors of the times are carried over, so the speed stays right. */
  let owed = 0;
  return {
    add({ data, duration }: Frame) {
      // Pixels that stay the same become see-through, which makes the file much smaller.
      const changed = new Uint8ClampedArray(data);
      if (before) {
        for (let at = 0; at < data.length; at += 4) {
          const same = Math.abs(data[at] - before[at]) + Math.abs(data[at + 1] - before[at + 1]) + Math.abs(data[at + 2] - before[at + 2]) < 12;
          if (same) changed[at + 3] = 0;
          else before.set(data.subarray(at, at + 4), at);
        }
      } else before = new Uint8ClampedArray(data);
      const { colors, pixels } = reduceColors(changed, mostColors);
      const depth = Math.max(2, Math.ceil(Math.log2(Math.max(2, colors.length))));
      const table = new Uint8Array(3 << depth);
      colors.forEach((color, index) => table.set(color.slice(0, 3), index * 3));
      const clear = colors.findIndex((color) => color[3] < 128);
      owed += duration * 100;
      const delay = Math.max(2, Math.round(owed));
      owed -= delay;
      parts.push(Uint8Array.from([
        0x21, 0xf9, 4, clear < 0 ? 0x04 : 0x05, ...short(delay), Math.max(0, clear), 0,
        0x2c, 0, 0, 0, 0, ...short(width), ...short(height), 0x80 | (depth - 1),
      ]), table);
      const packed = packPixels(pixels, depth);
      const blocks = new Uint8Array(packed.length + Math.ceil(packed.length / 255) + 2);
      let to = 0;
      blocks[to++] = depth;
      for (let from = 0; from < packed.length; from += 255) {
        const block = packed.slice(from, from + 255);
        blocks[to++] = block.length;
        blocks.set(block, to);
        to += block.length;
      }
      parts.push(blocks);
    },
    finish: () => new Blob([...parts, Uint8Array.of(0x3b)], { type: "image/gif" }),
  };
}
