"use client";

import { Info } from "lucide-react";
import PagesTool from "../components/workspace/PagesTool";
import { Tip } from "../components/workspace/Workspace";
import { pagesToJpg } from "../lib/pagePictures";
import { count } from "../lib/pageOrder";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose a file", text: "Pick it, or drop it on the page." },
  { title: "Choose the pages", text: "Take all of them, or only the ones you need." },
  { title: "Save", text: "One page gives a JPG. Several come together in a ZIP file." },
];
const QUESTIONS = [
  { title: "Is my file uploaded?", text: "No. The tool runs in your browser, so the file stays on your device." },
  { title: "How sharp are the pictures?", text: "144 pixels per inch. That is enough for screens and everyday printing." },
  { title: "Can I select the text?", text: "No. A picture has no text in it. Keep your PDF if you still need that." },
];

export default function PdfToJpgPage() {
  return (
    <PagesTool
      tool={findTool("/pdf-to-jpg")} intro="Save pages as pictures." description="Choose one file. You pick the pages next."
      steps={STEPS} questions={QUESTIONS} next={["/images-to-pdf", "/pdf-to-word", "/extract-pages", "/compress"]} start="all"
      words={{
        title: "Pages to save", chosen: "chosen", yes: "Save", no: "Left out", all: "Choose all", none: "Choose none",
        choose: "Save this page", skip: "Leave this page out",
      }}
      outcome={(chosen, pageCount) => ({
        // Pictures in a ZIP carry their page number, and so does a single one.
        ...(chosen.length === 1 ? { kind: "JPG", ending: `-page-${chosen[0] + 1}.jpg` } : { kind: "ZIP file", ending: ".zip" }),
        contents: count(chosen.length, "picture"), button: `Save ${count(chosen.length, "picture")}`,
        summary: `${chosen.length} of ${count(pageCount, "page")} chosen`,
        missing: chosen.length === 0 ? "Choose at least one page" : undefined,
      })}
      make={({ file, chosen, name }, report) => pagesToJpg(file, chosen, name, report)}
      failed="The pictures couldn't be made. The PDF may be too large for this device."
      note={(chosen) => chosen.length > 1 && (
        <p className="text-muted">Open the ZIP file to get your pictures. To download just one, go back and choose only that page.</p>
      )}
    >
      <Tip icon={Info}>144 pixels per inch, sharp enough for screens and everyday printing.</Tip>
    </PagesTool>
  );
}
