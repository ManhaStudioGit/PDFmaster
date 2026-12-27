"use client";

import PrintTool from "../components/workspace/PrintTool";
import { readWord } from "../lib/docs/readWord";
import { toWebPage } from "../lib/docs/write.ts";
import { withoutEnding } from "../lib/pageOrder";
import { findTool } from "../lib/tools";
import { ReadableError } from "../lib/useOneFile";

const STEPS = [
  { title: "Choose a Word file", text: "Pick a .docx file, or drop it on the page." },
  { title: "Check the preview", text: "Choose the paper and how large everything is." },
  { title: "Save", text: "Your browser writes the PDF. Your Word file does not change." },
];
const QUESTIONS = [
  { title: "Is my file uploaded?", text: "No. The tool runs in your browser, so the file stays on your device." },
  { title: "Will it look the same?", text: "Not exactly. Text, headings, lists, tables, links and pictures come along. Fonts, columns, headers and footers do not." },
  { title: "I need the exact layout.", text: "Open the file in Word, Google Docs or LibreOffice and save it as a PDF there." },
];

export default function WordToPdfPage() {
  return (
    <PrintTool
      tool={findTool("/word-to-pdf")} intro="Turn a Word file into a PDF that opens everywhere." steps={STEPS} questions={QUESTIONS}
      next={["/pdf-to-word", "/merge", "/protect-pdf", "/convert-documents"]}
      uploadTitle="Drop your Word file here" description="Choose one .docx file. You see the pages next."
      wrongKind="isn't a .docx file. Save older .doc files as .docx first" failed="This Word file couldn't be read. It may be damaged, or locked with a password."
      tip="The layout is simpler than in Word. Fonts, columns, headers and footers are not kept."
      read={async (file) => {
        const blocks = await readWord(file);
        if (blocks.length === 0) throw new ReadableError("This Word file has no text or pictures.");
        return {
          html: toWebPage(blocks, withoutEnding(file.name)),
          facts: [
            { label: "Tables", value: blocks.filter((block) => block.kind === "table").length },
            { label: "Pictures", value: blocks.filter((block) => block.kind === "picture").length },
          ],
        };
      }}
    />
  );
}
