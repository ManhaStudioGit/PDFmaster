/**
 * The end of a PDF says where everything is, so a file that was cut off can't be opened.
 * This writes a new end from the pages that are still there. Null when there are none.
 */
export function writeNewEnd(bytes: Uint8Array): Uint8Array | null {
  let text = "";
  for (let at = 0; at < bytes.length; at += 0x8000) text += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
  let highest = 0;
  let catalog = 0;
  // A page that was saved twice counts once.
  const pages = new Set<number>();
  for (const match of text.matchAll(/(?<!\d)(\d{1,8})\s+\d{1,5}\s+obj\b/g)) {
    const number = Number(match[1]);
    highest = Math.max(highest, number);
    const start = match.index + match[0].length;
    const body = text.slice(start, start + 4000).split(/endobj|\bstream\b/, 1)[0];
    if (/\/Type\s*\/Catalog\b/.test(body)) catalog = number;
    if (/\/Type\s*\/Page(?![A-Za-z])/.test(body)) pages.add(number);
  }
  if (!catalog && pages.size === 0) return null;
  // What was cut in the middle is left out, but a cut picture can still show its upper part.
  const lastEnd = text.lastIndexOf("endobj") + 6;
  const stream = /\bobj\b[\s\S]*?\bstream\r?\n/.test(text.slice(lastEnd));
  const kept = stream ? bytes : bytes.subarray(0, lastEnd);
  let end = stream ? "\nendstream\nendobj\n" : "\n";
  if (!catalog) {
    catalog = highest + 1;
    const kids = [...pages].map((number) => `${number} 0 R`).join(" ");
    end += `${catalog} 0 obj\n<< /Type /Catalog /Pages ${catalog + 1} 0 R >>\nendobj\n${catalog + 1} 0 obj\n<< /Type /Pages /Kids [${kids}] /Count ${pages.size} >>\nendobj\n`;
  }
  end += `trailer\n<< /Size ${highest + 3} /Root ${catalog} 0 R >>\nstartxref\n0\n%%EOF\n`;
  const added = Uint8Array.from(end, (letter) => letter.charCodeAt(0));
  const whole = new Uint8Array(kept.length + added.length);
  whole.set(kept);
  whole.set(added, kept.length);
  return whole;
}
