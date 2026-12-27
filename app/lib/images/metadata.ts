import { PNG_START, pngChunk } from "./smallPng.ts";

/** Hidden details in a picture, in words for the person. */
export type Details = {
  /** Latitude and longitude. */
  place?: [number, number];
  camera?: string;
  taken?: string;
  program?: string;
  author?: string;
  /** Bytes of details that will be taken out. */
  size: number;
};

const ascii = (bytes: Uint8Array, from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
const viewOf = (bytes: Uint8Array) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

/** Reads what a camera wrote into a photo. `bytes` start at the "II" or "MM" mark. */
export function readExif(bytes: Uint8Array): Omit<Details, "size"> & { orientation: number } {
  const found: ReturnType<typeof readExif> = { orientation: 1 };
  const view = viewOf(bytes);
  const little = view.getUint16(0) === 0x4949;
  const u16 = (at: number) => view.getUint16(at, little);
  const u32 = (at: number) => view.getUint32(at, little);
  /** The entries of a list, by their number. */
  const list = (at: number) => {
    const entries = new Map<number, { type: number; count: number; at: number }>();
    for (let i = 0; i < u16(at); i++) {
      const entry = at + 2 + i * 12;
      const type = u16(entry + 2);
      const count = u32(entry + 4);
      const size = count * ([0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8][type] ?? 1);
      entries.set(u16(entry), { type, count, at: size > 4 ? u32(entry + 8) : entry + 8 });
    }
    return entries;
  };
  try {
    const main = list(u32(4));
    const text = (entries: typeof main, tag: number) => {
      const entry = entries.get(tag);
      return entry && ascii(bytes, entry.at, entry.at + entry.count).replace(/\0[\s\S]*$/, "").trim() || undefined;
    };
    const turn = main.get(0x0112);
    if (turn && u16(turn.at) >= 1 && u16(turn.at) <= 8) found.orientation = u16(turn.at);
    const [maker, model] = [text(main, 0x010f), text(main, 0x0110)];
    found.camera = model && maker && !model.startsWith(maker) ? `${maker} ${model}` : model ?? maker;
    found.program = text(main, 0x0131);
    found.author = text(main, 0x013b);
    found.taken = text(main, 0x0132);
    const more = main.get(0x8769);
    if (more) found.taken = text(list(u32(more.at)), 0x9003) ?? found.taken;
    const gps = main.get(0x8825);
    if (gps) {
      const entries = list(u32(gps.at));
      const degrees = (tag: number, negative: string) => {
        const entry = entries.get(tag);
        if (!entry || entry.count < 3) return null;
        const [d, m, s] = [0, 8, 16].map((step) => u32(entry.at + step) / (u32(entry.at + step + 4) || 1));
        return (d + m / 60 + s / 3600) * (text(entries, tag - 1) === negative ? -1 : 1);
      };
      const [latitude, longitude] = [degrees(2, "S"), degrees(4, "W")];
      if (latitude !== null && longitude !== null) found.place = [latitude, longitude];
    }
  } catch {
    // Damaged details are taken out all the same.
  }
  return found;
}

/** The only detail that stays: which way up the photo is. Without it, phone photos would lie on their side. */
function turnOnly(orientation: number) {
  const exif = new Uint8Array(26);
  const view = new DataView(exif.buffer);
  exif.set([0x4d, 0x4d, 0, 42]);
  view.setUint32(4, 8);
  view.setUint16(8, 1);
  view.setUint16(10, 0x0112);
  view.setUint16(12, 3);
  view.setUint32(14, 1);
  view.setUint16(18, orientation);
  return exif;
}

type Cleaned = { parts: Uint8Array[]; details: Details };
type Seen = Omit<Details, "size"> & { orientation: number };

function cleanJpeg(bytes: Uint8Array): Cleaned {
  const view = viewOf(bytes);
  const kept: Uint8Array[] = [];
  let seen: Seen = { orientation: 1 };
  let at = 2;
  while (at + 4 <= bytes.length) {
    if (bytes[at] !== 0xff) throw new Error("This JPG is damaged.");
    const marker = bytes[at + 1];
    if (marker === 0xff) {
      at++;
      continue;
    }
    if (marker === 0xda) break;
    const end = at + 2 + view.getUint16(at + 2);
    const isExif = marker === 0xe1 && ascii(bytes, at + 4, at + 8) === "Exif";
    if (isExif) seen = readExif(bytes.subarray(at + 10, end));
    // Color profiles and marks that say how the colors are stored are part of the picture.
    const isColor = (marker === 0xe2 && ascii(bytes, at + 4, at + 15) === "ICC_PROFILE") || marker === 0xee || marker === 0xe0;
    const isDetail = marker === 0xfe || (marker >= 0xe0 && marker <= 0xef);
    if (isColor || !isDetail) kept.push(bytes.subarray(at, end));
    at = end;
  }
  // Behind the picture there can be a second one, such as a depth map, with details of its own.
  let end = at;
  while (end < bytes.length - 1 && !(bytes[end] === 0xff && bytes[end + 1] === 0xd9)) end++;
  const head = [Uint8Array.of(0xff, 0xd8)];
  if (seen.orientation !== 1) {
    const exif = turnOnly(seen.orientation);
    head.push(Uint8Array.of(0xff, 0xe1, 0, exif.length + 8, 0x45, 0x78, 0x69, 0x66, 0, 0), exif);
  }
  return { parts: [...head, ...kept, bytes.subarray(at, end + 2)], details: { ...seen, size: 0 } };
}

const PNG_DETAILS = ["tEXt", "zTXt", "iTXt", "eXIf", "tIME", "caBX"];

function cleanPng(bytes: Uint8Array): Cleaned {
  const view = viewOf(bytes);
  const kept: Uint8Array[] = [];
  let seen: Seen = { orientation: 1 };
  let at = PNG_START.length;
  while (at + 12 <= bytes.length) {
    const end = at + 12 + view.getUint32(at);
    const name = ascii(bytes, at + 4, at + 8);
    if (name === "eXIf") seen = { ...seen, ...readExif(bytes.subarray(at + 8, end - 4)) };
    if (name === "tEXt") {
      const [key, value] = ascii(bytes, at + 8, Math.min(end - 4, at + 400)).split("\0");
      if (key === "Software") seen.program = value;
      if (key === "Author") seen.author = value;
    }
    if (!PNG_DETAILS.includes(name)) kept.push(bytes.subarray(at, end));
    at = end;
    if (name === "IEND") break;
  }
  if (seen.orientation !== 1) kept.splice(1, 0, pngChunk("eXIf", turnOnly(seen.orientation)));
  return { parts: [PNG_START, ...kept], details: { ...seen, size: 0 } };
}

function webpChunk(name: string, data: Uint8Array) {
  const chunk = new Uint8Array(8 + data.length + (data.length % 2));
  for (let i = 0; i < 4; i++) chunk[i] = name.charCodeAt(i);
  viewOf(chunk).setUint32(4, data.length, true);
  chunk.set(data, 8);
  return chunk;
}

function cleanWebp(bytes: Uint8Array): Cleaned {
  const view = viewOf(bytes);
  const kept: Uint8Array[] = [];
  let seen: Seen = { orientation: 1 };
  let header: Uint8Array | null = null;
  for (let at = 12; at + 8 <= bytes.length;) {
    const name = ascii(bytes, at, at + 4);
    const size = view.getUint32(at + 4, true);
    const data = bytes.subarray(at + 8, at + 8 + size);
    if (name === "EXIF") seen = readExif(ascii(data, 0, 4) === "Exif" ? data.subarray(6) : data);
    if (name === "VP8X") kept.push(header = webpChunk(name, data));
    else if (name !== "EXIF" && name !== "XMP ") kept.push(webpChunk(name, data));
    at += 8 + size + (size % 2);
  }
  // The header says which details follow.
  if (header) header[8] &= ~0b1100;
  if (header && seen.orientation !== 1) {
    header[8] |= 0b1000;
    kept.push(webpChunk("EXIF", turnOnly(seen.orientation)));
  }
  const start = new Uint8Array(12);
  start.set(bytes.subarray(0, 12));
  viewOf(start).setUint32(4, 4 + kept.reduce((sum, chunk) => sum + chunk.length, 0), true);
  return { parts: [start, ...kept], details: { ...seen, size: 0 } };
}

/** Takes hidden details out of a JPG, PNG or WebP. The picture itself is copied as it is, so it loses nothing. */
export function removeDetails(bytes: Uint8Array): Cleaned {
  const isPng = PNG_START.every((byte, index) => bytes[index] === byte);
  const isWebp = ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 12) === "WEBP";
  if (!isPng && !isWebp && !(bytes[0] === 0xff && bytes[1] === 0xd8)) throw new Error("This is not a JPG, PNG or WebP picture.");
  const cleaned = isPng ? cleanPng(bytes) : isWebp ? cleanWebp(bytes) : cleanJpeg(bytes);
  const size = cleaned.parts.reduce((sum, part) => sum + part.length, 0);
  return { ...cleaned, details: { ...cleaned.details, size: Math.max(0, bytes.length - size) } };
}
