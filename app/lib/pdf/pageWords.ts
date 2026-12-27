import type { Box } from "./geometry.ts";
import type { Piece } from "./words.ts";

export type PageWord = { text: string; page: number; box: Box };

/** The words on a page with their places, line by line. A PDF often stores one word in several pieces. */
export function wordsOnPage(pieces: Piece[], page: number): PageWord[][] {
  const lines: PageWord[][] = [];
  let open: PageWord | null = null;
  let last: Piece | null = null;
  for (const piece of pieces) {
    const { text, x, y, width, size } = piece;
    if (!text) continue;
    const sameLine: boolean = last !== null && Math.abs(last.y - y) < Math.max(2, size * 0.4) && x > last.x - size;
    if (!sameLine) lines.push([]);
    if (!sameLine || Math.abs(x - (last!.x + last!.width)) > size * 0.15) open = null;
    const letter = width / text.length;
    for (const part of text.matchAll(/\s+|\S+/g)) {
      if (!part[0].trim()) {
        open = null;
        continue;
      }
      const left = x + part.index * letter;
      const right = left + part[0].length * letter;
      if (open) {
        open.text += part[0];
        open.box.width = right - open.box.x;
      } else {
        open = { text: part[0], page, box: { x: left, y: y - size * 0.85, width: right - left, height: size * 1.15 } };
        lines[lines.length - 1].push(open);
      }
    }
    last = piece;
  }
  return lines.filter((line) => line.length > 0);
}

/** Joins the boxes of neighboring words on one line, so a changed sentence gets one mark. */
export function joinBoxes(words: PageWord[]) {
  const joined: { page: number; box: Box }[] = [];
  for (const { page, box } of words) {
    const last = joined.at(-1);
    const near = last && last.page === page && Math.abs(last.box.y - box.y) < 2 && box.x >= last.box.x && box.x - last.box.x - last.box.width < box.height;
    if (near) last.box.width = box.x + box.width - last.box.x;
    else joined.push({ page, box: { ...box } });
  }
  return joined;
}
