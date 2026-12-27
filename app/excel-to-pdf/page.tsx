"use client";

import PrintTool from "../components/workspace/PrintTool";
import { MOST_ROWS, readExcel, type Sheet, type SheetCell } from "../lib/docs/readExcel";
import { findTool } from "../lib/tools";
import { ReadableError } from "../lib/useOneFile";

const STEPS = [
  { title: "Choose a sheet", text: "Pick an .xlsx or .csv file, or drop it on the page." },
  { title: "Check the pages", text: "Wide tables shrink to fit the paper. Turn it sideways for more room." },
  { title: "Save", text: "Your browser writes the PDF. Your sheet does not change." },
];
const QUESTIONS = [
  { title: "Is my file uploaded?", text: "No. The tool runs in your browser, so the file stays on your device." },
  { title: "What comes along?", text: "The cells as you see them, joined cells, bold text and background colors, from every visible sheet." },
  { title: "What doesn't?", text: "Charts, pictures and column widths. Dates are written as year, month and day." },
];

const STYLE = `<style>body{font:10pt/1.35 Calibri,Carlito,"Noto Sans Bengali",Arial,sans-serif;color:#111}h2{font-size:14pt;margin:0 0 8px}
section+section{break-before:page;margin-top:32px}@media print{section+section{margin-top:0}}
table{border-collapse:collapse;width:max-content}td{border:1px solid #bbb;padding:3px 7px;vertical-align:top;max-width:320px;white-space:pre-wrap}
td.n{text-align:right;white-space:nowrap}td.b{font-weight:700}tr{break-inside:avoid}</style>`;
const escapeHtml = (text: string) => text.replace(/[&<>"]/g, (letter) => `&#${letter.charCodeAt(0)};`);

function cellToHtml({ text, number, bold, fill, across = 1, down = 1, covered }: SheetCell) {
  if (covered) return "";
  const look = [number && "n", bold && "b"].filter(Boolean).join(" ");
  return `<td${look ? ` class="${look}"` : ""}${across > 1 ? ` colspan="${across}"` : ""}${down > 1 ? ` rowspan="${down}"` : ""}${fill ? ` style="background:${fill}"` : ""}>${escapeHtml(text)}</td>`;
}

const sheetToHtml = ({ name, rows }: Sheet, named: boolean) =>
  `<section>${named && name ? `<h2>${escapeHtml(name)}</h2>` : ""}<table data-fit>${rows.map((row) => `<tr>${row.map(cellToHtml).join("")}</tr>`).join("")}</table></section>`;

export default function ExcelToPdfPage() {
  return (
    <PrintTool
      tool={findTool("/excel-to-pdf")} intro="Turn sheets into pages that fit the paper." steps={STEPS} questions={QUESTIONS}
      next={["/pdf-to-excel", "/merge", "/protect-pdf", "/compress"]}
      uploadTitle="Drop your sheet here" description="Choose one .xlsx or .csv file. You see the pages next."
      wrongKind="isn't an .xlsx or .csv file. Save older .xls files as .xlsx first" failed="This sheet couldn't be read. It may be damaged, or locked with a password."
      tip="Charts and pictures are not kept. Wide tables shrink until they fit."
      read={async (file) => {
        const sheets = await readExcel(file);
        if (sheets.length === 0) throw new ReadableError("This file has no cells with content.");
        const longest = Math.max(...sheets.map((sheet) => sheet.rows.length));
        return {
          html: STYLE + sheets.map((sheet) => sheetToHtml(sheet, sheets.length > 1)).join("\n"),
          sideways: Math.max(...sheets.map((sheet) => sheet.rows[0].length)) > 7,
          facts: [{ label: "Sheets", value: sheets.length }, { label: "Rows", value: sheets.reduce((sum, sheet) => sum + sheet.rows.length, 0) }],
          note: longest >= MOST_ROWS ? `Only the first ${MOST_ROWS.toLocaleString("en-US")} rows of each sheet are used.` : undefined,
        };
      }}
    />
  );
}
