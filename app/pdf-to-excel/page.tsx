"use client";

import { Info } from "lucide-react";
import { useState } from "react";
import { Choices } from "../components/ui/Controls";
import PagesTool from "../components/workspace/PagesTool";
import { PanelTitle, Tip } from "../components/workspace/Workspace";
import { sheetParts } from "../lib/docs/writeSheet.ts";
import { count } from "../lib/pageOrder";
import { readTable } from "../lib/pdf/tables.ts";
import { PdfFileError } from "../lib/pdfErrors";
import { findTool } from "../lib/tools";
import { readPieces } from "../lib/wordFile";
import { zipFiles } from "../lib/zipFiles";

const STEPS = [
  { title: "Choose a file", text: "Pick it, or drop it on the page." },
  { title: "Choose the pages with tables", text: "Leave the others out, so the sheet stays clean." },
  { title: "Save", text: "You get an .xlsx file. Numbers are real numbers, so you can add them up." },
];
const QUESTIONS = [
  { title: "Is my file uploaded?", text: "No. The tool runs in your browser, so the file stays on your device." },
  { title: "How does it find the columns?", text: "By the empty space between them. Simple tables work well. Joined cells and text in several columns can end up in the wrong place." },
  { title: "What about scans?", text: "A scan is a picture without text. Make it readable with OCR PDF first." },
];

export default function PdfToExcelPage() {
  const [together, setTogether] = useState(false);
  return (
    <PagesTool
      tool={findTool("/pdf-to-excel")} intro="Move tables into a sheet you can count with." description="Choose one file. You pick the pages next."
      steps={STEPS} questions={QUESTIONS} next={["/excel-to-pdf", "/pdf-to-word", "/pdf-to-markdown", "/extract-pages"]} start="all"
      words={{
        title: "Pages with tables", chosen: "chosen", yes: "Use", no: "Left out", all: "Choose all", none: "Choose none",
        choose: "Use this page", skip: "Leave this page out",
      }}
      outcome={(chosen, pageCount) => ({
        kind: "Excel file", contents: count(together ? 1 : chosen.length, "sheet"), ending: ".xlsx", button: "Save Excel file",
        summary: `${chosen.length} of ${count(pageCount, "page")} chosen`, missing: chosen.length === 0 ? "Choose at least one page" : undefined,
      })}
      make={async ({ pdf, chosen }, report) => {
        const pages: { name: string; rows: string[][] }[] = [];
        for (const [done, index] of chosen.entries()) {
          report(done + 1, chosen.length);
          pages.push({ name: `Page ${index + 1}`, rows: readTable(await readPieces(pdf, index + 1)) });
        }
        if (pages.every((page) => page.rows.length === 0)) throw new PdfFileError("noText");
        const parts = sheetParts(together ? [{ name: "Pages", rows: pages.flatMap((page) => page.rows) }] : pages);
        const zip = await zipFiles(Object.entries(parts).map(([name, data]) => ({ name, data })));
        return new Blob([zip], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      }}
      note={() => <p className="text-muted">Check the columns before you use the numbers, above all where cells were joined.</p>}
    >
      <div>
        <PanelTitle>Sheets</PanelTitle>
        <div className="mt-3">
          <Choices
            label="Sheets" hideLabel value={together ? "one" : "each"} onChange={(value) => setTogether(value === "one")}
            options={[
              { value: "each", label: "A sheet for each page" },
              { value: "one", label: "Everything on one sheet", hint: "For a long table over several pages." },
            ]}
          />
        </div>
      </div>
      <Tip icon={Info}>Works best with simple tables. Colors and lines are not kept.</Tip>
    </PagesTool>
  );
}
