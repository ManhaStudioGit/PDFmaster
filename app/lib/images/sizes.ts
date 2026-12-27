import type { Box } from "../pdf/geometry.ts";
import type { Size } from "./picture.ts";

export type Fit = "cut" | "edges" | "stretch";
export type NewSize =
  | { mode: "pixels"; width: number; height: number; /** The other side follows, so the shape stays. */ linked: false; fit: Fit }
  | { mode: "pixels"; side: "width" | "height"; length: number; linked: true }
  | { mode: "percent"; percent: number };

const whole = (value: number) => Math.max(1, Math.round(value));

/** The size a picture gets. */
export function sizeFor(picture: Size, wanted: NewSize): Size {
  if (wanted.mode === "percent") return { width: whole((picture.width * wanted.percent) / 100), height: whole((picture.height * wanted.percent) / 100) };
  if (!wanted.linked) return { width: wanted.width, height: wanted.height };
  const ratio = picture.width / picture.height;
  return wanted.side === "width"
    ? { width: wanted.length, height: whole(wanted.length / ratio) }
    : { width: whole(wanted.length * ratio), height: wanted.length };
}

/** Which part of the picture is used, and where it goes, when the new size has another shape. */
export function placeIn(picture: Size, size: Size, fit: Fit): { part: Box; place: Box } {
  const part = { x: 0, y: 0, width: picture.width, height: picture.height };
  const place = { x: 0, y: 0, ...size };
  if (fit === "cut") {
    const scale = Math.max(size.width / picture.width, size.height / picture.height);
    const [width, height] = [size.width / scale, size.height / scale];
    return { part: { x: (picture.width - width) / 2, y: (picture.height - height) / 2, width, height }, place };
  }
  if (fit === "edges") {
    const scale = Math.min(size.width / picture.width, size.height / picture.height);
    const [width, height] = [picture.width * scale, picture.height * scale];
    return { part, place: { x: (size.width - width) / 2, y: (size.height - height) / 2, width, height } };
  }
  return { part, place };
}

/**
 * Makes a picture that is not larger than a number of bytes. The quality goes down first.
 * When that is not enough, the picture gets smaller too. `encode` makes the picture at a scale and a quality.
 */
export async function fitBytes(limit: number, encode: (scale: number, quality: number) => Promise<Blob>, hasQuality: boolean) {
  let smallest: Blob | null = null;
  for (let scale = 1; scale > 0.03; scale *= 0.8) {
    const rough = await encode(scale, hasQuality ? 0.5 : 1);
    if (!smallest || rough.size < smallest.size) smallest = rough;
    if (rough.size > limit) continue;
    if (!hasQuality) return rough;
    let best = rough;
    let [low, high] = [0.5, 0.95];
    for (let step = 0; step < 5; step++) {
      const quality = (low + high) / 2;
      const tried = await encode(scale, quality);
      if (tried.size <= limit) [best, low] = [tried, quality];
      else high = quality;
    }
    return best;
  }
  return smallest!;
}
