import {
  PDFArray, PDFDict, PDFName, PDFNumber, PDFRawStream, PDFRef, decodePDFRawStream,
  type PDFDocument, type PDFObject,
} from "pdf-lib";

/** A picture as it is stored in the PDF. `pixels` holds `channels` bytes for each pixel, row by row. */
export type StoredPicture = { width: number; height: number } & (
  | { kind: "jpeg"; bytes: Uint8Array }
  | { kind: "pixels"; pixels: Uint8Array; channels: 1 | 3 }
);

/** A JPEG made from a stored picture, with its colors in RGB. */
export type RedrawnPicture = { width: number; height: number; bytes: Uint8Array };

const name = (key: string) => PDFName.of(key);
const APP1 = 0xe1;
const START_OF_SCAN = 0xda;

/** Leaves out the camera details, because their "turn this picture" note doesn't count inside a PDF. */
export function withoutCameraDetails(jpeg: Uint8Array) {
  const parts = [jpeg.subarray(0, 2)];
  let at = 2;
  while (at + 4 <= jpeg.length && jpeg[at] === 0xff && jpeg[at + 1] !== START_OF_SCAN) {
    const next = at + 2 + (jpeg[at + 2] << 8) + jpeg[at + 3];
    if (jpeg[at + 1] !== APP1) parts.push(jpeg.subarray(at, next));
    at = next;
  }
  parts.push(jpeg.subarray(at));
  const result = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}

/** PNG pictures store each byte as the difference from its neighbors. This puts the real values back. */
export function undoPngRows(data: Uint8Array, rowLength: number, step: number) {
  const rows = Math.floor(data.length / (rowLength + 1));
  const result = new Uint8Array(rows * rowLength);
  for (let row = 0; row < rows; row++) {
    const from = row * (rowLength + 1);
    const to = row * rowLength;
    const method = data[from];
    for (let i = 0; i < rowLength; i++) {
      const left = i >= step ? result[to + i - step] : 0;
      const up = row > 0 ? result[to + i - rowLength] : 0;
      const corner = row > 0 && i >= step ? result[to + i - rowLength - step] : 0;
      let guess = 0;
      if (method === 1) guess = left;
      else if (method === 2) guess = up;
      else if (method === 3) guess = (left + up) >> 1;
      else if (method === 4) {
        const estimate = left + up - corner;
        const [a, b, c] = [Math.abs(estimate - left), Math.abs(estimate - up), Math.abs(estimate - corner)];
        guess = a <= b && a <= c ? left : b <= c ? up : corner;
      }
      result[to + i] = data[from + 1 + i] + guess;
    }
  }
  return result;
}

function channelsOf(space: PDFObject | undefined): number | null {
  if (space === name("DeviceRGB")) return 3;
  if (space === name("DeviceGray")) return 1;
  if (!(space instanceof PDFArray)) return null;
  const kind = space.lookup(0);
  if (kind === name("CalRGB")) return 3;
  if (kind === name("CalGray")) return 1;
  if (kind !== name("ICCBased")) return null;
  const profile = space.lookup(1);
  const channels = profile instanceof PDFRawStream && profile.dict.lookup(name("N"));
  return channels instanceof PDFNumber ? channels.asNumber() : null;
}

const numberIn = (dict: PDFDict, key: string) => {
  const value = dict.lookup(name(key));
  return value instanceof PDFNumber ? value.asNumber() : null;
};

/** Reads a picture, or gives null for the rarer kinds that are left as they are. */
function readPicture(stream: PDFRawStream, channels: number | null): StoredPicture | null {
  const { dict, contents } = stream;
  const width = numberIn(dict, "Width");
  const height = numberIn(dict, "Height");
  if (!width || !height || (channels !== 1 && channels !== 3)) return null;
  if (numberIn(dict, "BitsPerComponent") !== 8 || dict.has(name("Decode")) || dict.lookup(name("Mask")) instanceof PDFArray) return null;

  const filterValue = dict.lookup(name("Filter"));
  const filters = filterValue instanceof PDFArray ? filterValue.asArray().map((item) => dict.context.lookup(item)) : [filterValue];
  const last = filters.at(-1);
  if (last === name("DCTDecode")) {
    let jpeg = contents;
    if (filters.length > 1) {
      // The JPEG itself is packed once more, for example as plain letters.
      const wrapping = dict.clone(dict.context);
      wrapping.set(name("Filter"), dict.context.obj(filters.slice(0, -1) as PDFName[]));
      wrapping.delete(name("DecodeParms"));
      jpeg = decodePDFRawStream(PDFRawStream.of(wrapping, contents)).decode();
    }
    return { kind: "jpeg", width, height, bytes: withoutCameraDetails(jpeg) };
  }
  if (last !== name("FlateDecode")) return null;

  let pixels = decodePDFRawStream(stream).decode();
  const settingsValue = dict.lookup(name("DecodeParms"));
  const settings = settingsValue instanceof PDFArray ? settingsValue.lookup(filters.length - 1) : settingsValue;
  const predictor = settings instanceof PDFDict ? numberIn(settings, "Predictor") ?? 1 : 1;
  if (predictor >= 10) pixels = undoPngRows(pixels, width * channels, channels);
  else if (predictor !== 1) return null;
  return pixels.length >= width * height * channels ? { kind: "pixels", width, height, channels, pixels } : null;
}

/**
 * Stores the pictures of a PDF again as lighter JPEGs. Text, lines and links stay exactly as they are.
 * `redraw` gives null when it can't open a picture. Gives the number of pictures that were left alone.
 */
export async function shrinkPictures(
  doc: PDFDocument,
  { redraw, always = false }: {
    redraw: (picture: StoredPicture) => Promise<RedrawnPicture | null>;
    /** Uses the new picture even when it isn't smaller, because it looks different. */
    always?: boolean;
  },
  onProgress: (done: number, total: number) => void = () => {},
) {
  const { context } = doc;
  const streams = context.enumerateIndirectObjects().filter((entry): entry is [PDFRef, PDFRawStream] => {
    const [, object] = entry;
    return object instanceof PDFRawStream && object.dict.lookup(name("Subtype")) === name("Image");
  });
  // These say which parts of another picture are see-through, so they are not pictures themselves.
  const masks = new Set<unknown>();
  for (const [, { dict }] of streams) {
    for (const key of ["SMask", "Mask"]) masks.add(dict.get(name(key)));
  }
  const pictures = streams.filter(([ref, { dict }]) => !masks.has(ref) && `${dict.lookup(name("ImageMask"))}` !== "true");

  let leftAlone = 0;
  for (const [index, [ref, stream]] of pictures.entries()) {
    onProgress(index + 1, pictures.length);
    const { dict } = stream;
    const softMask = dict.lookup(name("SMask"));
    const tiedToMask = softMask instanceof PDFRawStream && softMask.dict.has(name("Matte"));
    const channels = channelsOf(dict.lookup(name("ColorSpace")));
    let redrawn: RedrawnPicture | null = null;
    try {
      const picture = tiedToMask ? null : readPicture(stream, channels);
      redrawn = picture && await redraw(picture);
    } catch (error) {
      // One damaged picture is no reason to stop.
      console.error(error);
    }
    if (!redrawn) leftAlone++;
    if (!redrawn || (!always && redrawn.bytes.length >= stream.contents.length)) continue;

    const next = dict.clone(context);
    next.set(name("Width"), PDFNumber.of(redrawn.width));
    next.set(name("Height"), PDFNumber.of(redrawn.height));
    next.set(name("Filter"), name("DCTDecode"));
    next.delete(name("DecodeParms"));
    if (channels !== 3) next.set(name("ColorSpace"), name("DeviceRGB"));
    context.assign(ref, PDFRawStream.of(next, redrawn.bytes));
  }
  return { pictures: pictures.length, leftAlone };
}
