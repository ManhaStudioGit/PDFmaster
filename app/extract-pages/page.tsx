"use client";

import { useState } from "react";
import { Choices } from "../components/ui/Controls";
import PagesTool from "../components/workspace/PagesTool";
import { PanelTitle } from "../components/workspace/Workspace";
import { loadForSaving } from "../lib/browser";
import { count } from "../lib/pageOrder";
import { extractPages } from "../lib/pdf/pages.ts";
import { findTool } from "../lib/tools";
import { zipFiles } from "../lib/zipFiles";

const STEPS = [
  { title: "Choose a file", text: "Pick it, or drop it on the page." },
  { title: "Tick the pages to take", text: "Press the pages, or type their numbers." },
  { title: "Save", text: "Put them in one PDF, or get a PDF for each page." },
];
const QUESTIONS = [
  { title: "Is my file uploaded?", text: "No. The tool runs in your browser, so the file stays on your device." },
  { title: "Do pages lose quality?", text: "No. They are copied as they are, with their text and pictures." },
  { title: "Can I change the order?", text: "Use Organize PDF for that. It moves, turns and copies pages." },
];

export default function ExtractPagesPage() {
  const [separate, setSeparate] = useState(false);
  return (
    <PagesTool
      tool={findTool("/extract-pages")} intro="Save chosen pages as a new PDF, or each as its own." description="Choose one file. You tick the pages next."
      steps={STEPS} questions={QUESTIONS} next={["/organize-pdf", "/merge", "/rotate", "/pdf-to-jpg"]}
      suffix="-pages" forEditing start="none"
      words={{
        title: "Pages to take", chosen: "chosen", yes: "Chosen", all: "Choose all", none: "Choose none",
        choose: "Take this page", skip: "Leave this page out",
      }}
      outcome={(chosen, pageCount) => {
        const zipped = separate && chosen.length > 1;
        return {
          kind: zipped ? "ZIP file" : "PDF", contents: zipped ? count(chosen.length, "PDF") : count(chosen.length, "page"),
          ending: zipped ? ".zip" : ".pdf", button: zipped ? `Save ${chosen.length} PDFs` : "Save PDF",
          summary: `${chosen.length} of ${count(pageCount, "page")} chosen`,
          missing: chosen.length === 0 ? "Choose at least one page" : undefined,
        };
      }}
      make={async ({ file, chosen, name }, report) => {
        if (!separate || chosen.length === 1) return extractPages(await loadForSaving(file), chosen);
        const files: { name: string; data: Uint8Array }[] = [];
        for (const [done, index] of chosen.entries()) {
          report(done + 1, chosen.length);
          // Copying uses the document up, so each page starts from a fresh one.
          files.push({ name: `${name}-${index + 1}.pdf`, data: await extractPages(await loadForSaving(file), [index]) });
        }
        return zipFiles(files);
      }}
      note={(chosen) => separate && chosen.length > 1 && <p className="text-muted">Open the ZIP file to get your PDFs.</p>}
    >
      <div>
        <PanelTitle>Save as</PanelTitle>
        <div className="mt-3">
          <Choices
            label="Save as" hideLabel value={separate ? "separate" : "one"} onChange={(value) => setSeparate(value === "separate")}
            options={[
              { value: "one", label: "One PDF", hint: "All chosen pages together." },
              { value: "separate", label: "A PDF for each page", hint: "They come in a ZIP file." },
            ]}
          />
        </div>
      </div>
    </PagesTool>
  );
}
