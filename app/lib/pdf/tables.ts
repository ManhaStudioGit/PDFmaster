import type { Piece } from "./words.ts";

type Cell = { text: string; x: number; end: number };
type Row = { y: number; size: number; cells: Cell[] };

/** Letters closer together than this share of their size belong to the same cell. */
const SAME_CELL = 0.9;

function rowsOf(pieces: Piece[]) {
  const rows: (Row & { pieces: Piece[] })[] = [];
  for (const piece of pieces.filter(({ text }) => text.trim() !== "").sort((a, b) => a.y - b.y)) {
    const row = rows.at(-1);
    if (row && Math.abs(piece.y - row.y) < Math.max(3, piece.size * 0.45)) row.pieces.push(piece);
    else rows.push({ y: piece.y, size: piece.size, cells: [], pieces: [piece] });
  }
  for (const row of rows) {
    for (const { text, x, width, size } of row.pieces.sort((a, b) => a.x - b.x)) {
      const last = row.cells.at(-1);
      const gap = last ? x - last.end : Infinity;
      if (last && gap < size * SAME_CELL) {
        last.text += gap > size * 0.15 && !/\s$/.test(last.text) ? ` ${text}` : text;
        last.end = Math.max(last.end, x + width);
      } else row.cells.push({ text, x, end: x + width });
    }
  }
  return rows;
}

/** Where columns end and the next ones start: places that almost no row writes across. */
function columnBreaks(rows: Row[]) {
  const wide = rows.filter((row) => row.cells.length > 1);
  if (wide.length === 0) return [];
  const right = Math.ceil(Math.max(...wide.flatMap((row) => row.cells.map((cell) => cell.end))));
  const uses = new Uint16Array(right + 2);
  for (const row of wide) {
    for (const cell of row.cells) for (let x = Math.max(0, Math.floor(cell.x)); x <= cell.end; x++) uses[x]++;
  }
  const few = Math.floor(wide.length * 0.08);
  const breaks: number[] = [];
  let from = -1;
  let seen = false;
  for (let x = 0; x <= right; x++) {
    if (uses[x] <= few) {
      if (from < 0) from = x;
    } else {
      if (seen && from >= 0 && x - from >= 3) breaks.push((from + x) / 2);
      from = -1;
      seen = true;
    }
  }
  return breaks;
}

/** Puts the text of a page into rows and columns, as far as its places on the page show them. */
export function readTable(pieces: Piece[]): string[][] {
  const rows = rowsOf(pieces);
  const breaks = columnBreaks(rows);
  return rows.map((row) => {
    const cells: string[] = Array(breaks.length + 1).fill("");
    for (const cell of row.cells) {
      // A line over the whole width, such as a title, starts in the column where it begins.
      const place = row.cells.length === 1 ? cell.x + 1 : (cell.x + cell.end) / 2;
      const column = breaks.filter((at) => at < place).length;
      cells[column] = [cells[column], cell.text.trim()].filter(Boolean).join(" ");
    }
    return cells;
  });
}

/** Reads "1,234.50" as a number. Codes such as "007", dates and phone numbers stay text. */
export function asNumber(text: string): number | null {
  const bare = text.trim().replace(/^\((.*)\)$/, "-$1").replace(/^[\u2212\u2013]/, "-");
  if (!/^-?(\d{1,3}(,\d{2,3})+|\d+)(\.\d+)?$/.test(bare) || /^-?0\d/.test(bare)) return null;
  const digits = bare.replace(/\D/g, "");
  return digits.length > 15 ? null : Number(bare.replace(/,/g, ""));
}
