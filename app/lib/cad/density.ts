/** Writes the pixels per inch into a JPG, so it prints at the size of its paper. */
export function withDensity(jpg: Uint8Array<ArrayBuffer>, dpi: number) {
  const marker = jpg[2] === 0xff && jpg[3] === 0xe0 && String.fromCharCode(...jpg.subarray(6, 10)) === "JFIF";
  if (!marker) return jpg;
  const view = new DataView(jpg.buffer, jpg.byteOffset);
  view.setUint8(13, 1);
  view.setUint16(14, dpi);
  view.setUint16(16, dpi);
  return jpg;
}
