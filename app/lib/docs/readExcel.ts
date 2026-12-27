import { isKind } from "../fileKinds";
import { cellPlace, readCsv, readLook, showNumber, type NumberLook } from "./cells.ts";
import { all, attr, child, first, openOfficeFile } from "./officeFile";
import { readText } from "./readDocument";

export type SheetCell = { text: string; number?: boolean; bold?: boolean; fill?: string; across?: number; down?: number; /** Covered by a cell that stretches over it. */ covered?: boolean };
export type Sheet = { name: string; rows: SheetCell[][] };

/** More rows than this would take many minutes to lay out. */
export const MOST_ROWS = 20_000;

/** Reads the cells of an .xlsx or .csv file as they are shown. Charts, pictures and most colors are not read. */
export async function readExcel(file: File): Promise<Sheet[]> {
  if (!isKind(file, "excel")) throw new Error("This is not a sheet.");
  if (/\.csv$/i.test(file.name)) {
    const rows = readCsv(await readText(file)).slice(0, MOST_ROWS);
    return [{ name: "", rows: rows.map((row) => row.map((text) => ({ text, number: /^-?[\d.,\s]+%?$/.test(text) }))) }];
  }

  const office = await openOfficeFile(file);
  const workbook = await office.xml("xl/workbook.xml");
  if (!workbook) throw new Error("This is not an Excel file.");
  const links = await office.links("xl/workbook.xml");
  // Letters inside one cell can look different, so a text can come in pieces.
  const textIn = (element: Element) => all(element, "t").filter((part) => part.parentElement?.localName !== "rPh").map((part) => part.textContent).join("");
  const strings = all(await office.xml("xl/sharedStrings.xml"), "si").map(textIn);

  const styles = await office.xml("xl/styles.xml");
  const patterns = new Map(all(styles, "numFmt").map((format) => [Number(attr(format, "numFmtId")), attr(format, "formatCode")!]));
  const bold = [...(first(styles, "fonts")?.children ?? [])].map((font) => child(font, "b") !== null && attr(child(font, "b"), "val") !== "0");
  const fills = [...(first(styles, "fills")?.children ?? [])].map((fill) => /^FF([0-9A-F]{6})$/i.exec(attr(first(fill, "fgColor"), "rgb") ?? "")?.[1]);
  const looks = [...(first(styles, "cellXfs")?.children ?? [])].map((format) => {
    const id = Number(attr(format, "numFmtId") ?? 0);
    const fill = fills[Number(attr(format, "fillId") ?? 0)];
    return { number: readLook(id, patterns.get(id)), bold: bold[Number(attr(format, "fontId") ?? 0)], fill: fill && `#${fill}` };
  });
  const general: NumberLook = readLook(0);
  const since1904 = ["1", "true"].includes(attr(first(workbook, "workbookPr"), "date1904") ?? "");

  const sheets: Sheet[] = [];
  for (const sheet of all(workbook, "sheet")) {
    const path = links.get(attr(sheet, "id") ?? "")?.target;
    const hidden = (attr(sheet, "state") ?? "visible") !== "visible";
    const content = path && !hidden ? await office.xml(path) : null;
    if (!content) continue;
    const rows: SheetCell[][] = [];
    for (const [order, row] of all(first(content, "sheetData"), "row").entries()) {
      const place = Number(attr(row, "r") ?? order + 1) - 1;
      if (place >= MOST_ROWS || attr(row, "hidden") === "1") continue;
      const cells: SheetCell[] = [];
      for (const cell of row.children) {
        const column = cellPlace(attr(cell, "r") ?? "")?.column ?? cells.length;
        const look = looks[Number(attr(cell, "s") ?? 0)];
        const type = attr(cell, "t");
        const value = child(cell, "v")?.textContent ?? "";
        let text = value;
        let number = false;
        if (type === "s") text = strings[Number(value)] ?? "";
        else if (type === "inlineStr") text = textIn(cell);
        else if (type === "b") text = value === "1" ? "TRUE" : "FALSE";
        else if (value !== "" && type !== "str" && type !== "e" && Number.isFinite(Number(value))) {
          const kind = look?.number ?? general;
          const isDay = kind.kind === "date" || kind.kind === "dateTime";
          text = showNumber(Number(value) + (since1904 && isDay ? 1462 : 0), kind);
          number = true;
        }
        cells[column] = { text, number, bold: look?.bold, fill: look?.fill };
      }
      rows[place] = Array.from(cells, (cell) => cell ?? { text: "" });
    }
    for (const merge of all(content, "mergeCell")) {
      const [from, to] = (attr(merge, "ref") ?? "").split(":").map(cellPlace);
      const start = from && rows[from.row]?.[from.column];
      if (!from || !to || !start) continue;
      start.across = to.column - from.column + 1;
      start.down = to.row - from.row + 1;
      for (let row = from.row; row <= to.row; row++) {
        for (let column = from.column; column <= to.column; column++) {
          if (row === from.row && column === from.column) continue;
          rows[row] ??= [];
          rows[row][column] = { text: "", covered: true };
        }
      }
    }
    sheets.push({ name: attr(sheet, "name") ?? "", rows: trim(rows) });
  }
  return sheets.filter((sheet) => sheet.rows.length > 0);
}

/** Takes away empty rows and columns around the content, and makes all rows equally long. */
function trim(sparse: SheetCell[][]): SheetCell[][] {
  const rows = Array.from(sparse, (row) => Array.from(row ?? [], (cell) => cell ?? { text: "" }));
  const isUsed = (cell: SheetCell) => cell.text !== "" || cell.covered || cell.fill !== undefined;
  const used = rows.map((row) => row.findLastIndex(isUsed) + 1);
  const width = Math.max(0, ...used);
  const top = used.findIndex((length) => length > 0);
  if (top < 0) return [];
  const left = Math.min(...rows.map((row) => row.findIndex(isUsed)).filter((index) => index >= 0));
  return rows.slice(top, used.findLastIndex((length) => length > 0) + 1)
    .map((row) => Array.from({ length: width - left }, (_, column) => row[column + left] ?? { text: "" }));
}
