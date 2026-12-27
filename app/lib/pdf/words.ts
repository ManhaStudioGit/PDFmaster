/** One run of letters. `y` is the baseline, measured from the top of the page. All sizes are in points. */
export type Piece = { text: string; x: number; y: number; width: number; size: number };

export type TextBlock = { kind: "text"; text: string; y: number; style: "plain" | "title" | "heading" | "bullet" };

export type TextChoices = {
  /** Finds headings, lists and whole paragraphs. Without it, every line stays on its own. */
  structure: boolean;
  /** Keeps lines with only a page number. */
  pageNumbers: boolean;
};

type Line = { text: string; x: number; end: number; y: number; size: number };

/** Pieces closer together than this are on the same line. */
const SAME_LINE = 5;
const BULLET = /^[•◦▪■●‣∙·–*-]\s+/;
const NUMBERED = /^(\d{1,3}|[a-z])[.)]\s+/i;
const PAGE_NUMBER = /^[-–\s]*(page\s*)?\d{1,4}(\s*(of|\/|-)\s*\d{1,4})?[-–\s]*$/i;

function linesOf(pieces: Piece[]) {
  const lines: Line[] = [];
  for (const { text, x, y, width, size } of pieces) {
    const line = lines.at(-1);
    if (line && Math.abs(y - line.y) < SAME_LINE) {
      const apart = Math.abs(x - line.end) > size * 0.15 && !/\s$/.test(line.text) && !/^\s/.test(text);
      line.text += apart ? ` ${text}` : text;
      line.end = Math.max(line.end, x + width);
      if (text.trim()) line.size = Math.max(line.size, size);
    } else lines.push({ text, x, y, end: x + width, size });
  }
  return lines.map((line) => ({ ...line, text: line.text.trim() })).filter((line) => line.text !== "");
}

/** The letter size most of the text has. */
export function usualSize(pages: Piece[][]) {
  const letters = new Map<number, number>();
  for (const { text, size } of pages.flat()) {
    const rounded = Math.round(size * 2) / 2;
    letters.set(rounded, (letters.get(rounded) ?? 0) + text.trim().length);
  }
  return [...letters].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0;
}

/** Turns the letters on a page into paragraphs, in the order the PDF has them. */
export function arrangeText(pieces: Piece[], pageHeight: number, usual: number, { structure, pageNumbers }: TextChoices): TextBlock[] {
  const nearEdge = (line: Line) => line.y < pageHeight * 0.1 || line.y > pageHeight * 0.9;
  const lines = linesOf(pieces).filter((line) => pageNumbers || !nearEdge(line) || !PAGE_NUMBER.test(line.text));
  if (!structure) return lines.map(({ text, y }) => ({ kind: "text", text, y, style: "plain" }));

  const blocks: (TextBlock & { last: Line })[] = [];
  const rightEdge = Math.max(0, ...lines.filter((line) => line.size < usual * 1.15).map((line) => line.end));
  for (const line of lines) {
    const large = line.size / usual;
    const style = BULLET.test(line.text) ? "bullet" : line.text.length > 140 || large < 1.15 ? "plain" : large >= 1.6 ? "title" : "heading";
    const previous = blocks.at(-1);
    if (previous) {
      const { last } = previous;
      const below = line.y - last.y;
      const follows = below > 0 && below < last.size * 1.75 && Math.abs(line.size - last.size) < 0.6;
      const isHeading = style === "title" || style === "heading";
      // A line that stops early is the end of its paragraph.
      const wasFull = last.end > rightEdge - (rightEdge - last.x) * 0.2;
      const goesOn = isHeading
        ? previous.style === style
        : style === "plain" && !NUMBERED.test(line.text) && (previous.style === "plain" || previous.style === "bullet") && wasFull;
      if (follows && goesOn) {
        previous.text += ` ${line.text}`;
        previous.last = line;
        continue;
      }
    }
    blocks.push({ kind: "text", text: style === "bullet" ? line.text.replace(BULLET, "") : line.text, y: line.y, style, last: line });
  }
  return blocks.map(({ kind, text, y, style }) => ({ kind, text, y, style }));
}

export type Area = { left: number; top: number; right: number; bottom: number };

/** Joins areas that touch, because one photo is often stored as several strips. */
export function joinAreas(areas: Area[]) {
  const joined: Area[] = [];
  for (const area of areas) {
    let next = area;
    for (let i = joined.length - 1; i >= 0; i--) {
      const other = joined[i];
      if (other.left > next.right + 1 || other.right < next.left - 1 || other.top > next.bottom + 1 || other.bottom < next.top - 1) continue;
      next = {
        left: Math.min(other.left, next.left), top: Math.min(other.top, next.top),
        right: Math.max(other.right, next.right), bottom: Math.max(other.bottom, next.bottom),
      };
      joined.splice(i, 1);
      i = joined.length;
    }
    joined.push(next);
  }
  return joined;
}
