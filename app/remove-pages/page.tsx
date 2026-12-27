"use client";

import PagesTool from "../components/workspace/PagesTool";
import { loadForSaving } from "../lib/browser";
import { count } from "../lib/pageOrder";
import { extractPages } from "../lib/pdf/pages.ts";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose a file", text: "Pick it, or drop it on the page." },
  { title: "Tick the pages to remove", text: "Press the pages, or type their numbers." },
  { title: "Save", text: "You get a new PDF without them. Your original does not change." },
];
const QUESTIONS = [
  { title: "Is my file uploaded?", text: "No. The tool runs in your browser, so the file stays on your device." },
  { title: "Are the pages really gone?", text: "Yes. Removed pages are not in the new file, not even hidden." },
  { title: "What about locked files?", text: "Remove the password with Unlock PDF first, then choose the new file here." },
];

export default function RemovePagesPage() {
  return (
    <PagesTool
      tool={findTool("/remove-pages")} intro="Take out the pages you don't need." description="Choose one file. You tick the pages to remove next."
      steps={STEPS} questions={QUESTIONS} next={["/organize-pdf", "/merge", "/compress", "/page-numbers"]}
      suffix="-shorter" forEditing start="none" removes
      words={{
        title: "Pages to remove", chosen: "to remove", yes: "Removed", all: "Tick all", none: "Tick none",
        choose: "Remove this page", skip: "Keep this page",
      }}
      outcome={(chosen, pageCount) => {
        const left = pageCount - chosen.length;
        return {
          contents: count(left, "page"), ending: ".pdf", button: "Save PDF",
          summary: chosen.length ? `${count(left, "page")} stay` : count(pageCount, "page"),
          missing: chosen.length === 0 ? "Tick the pages to remove" : left === 0 ? "Keep at least one page" : undefined,
        };
      }}
      make={async ({ file, chosen, pageCount }) => {
        const gone = new Set(chosen);
        const left = Array.from({ length: pageCount }, (_, index) => index).filter((index) => !gone.has(index));
        return extractPages(await loadForSaving(file), left);
      }}
    />
  );
}
