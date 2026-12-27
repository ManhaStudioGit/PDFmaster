"use client";

import PrintTool from "../components/workspace/PrintTool";
import { readSlides } from "../lib/docs/readSlides";
import { findTool } from "../lib/tools";
import { ReadableError } from "../lib/useOneFile";

const STEPS = [
  { title: "Choose a presentation", text: "Pick a .pptx file, or drop it on the page." },
  { title: "Check the slides", text: "Each slide becomes one page." },
  { title: "Save", text: "Your browser writes the PDF. Your presentation does not change." },
];
const QUESTIONS = [
  { title: "Is my file uploaded?", text: "No. The tool runs in your browser, so the file stays on your device." },
  { title: "Will it look the same?", text: "Close, not exactly. Text, pictures, tables and simple shapes come along. Charts, diagrams, special shapes and your own fonts may not." },
  { title: "I need the exact look.", text: "Open the file in PowerPoint, Google Slides or LibreOffice and save it as a PDF there." },
];

export default function PowerPointToPdfPage() {
  return (
    <PrintTool
      tool={findTool("/powerpoint-to-pdf")} intro="Turn slides into a PDF, one slide on each page." steps={STEPS} questions={QUESTIONS}
      next={["/pdf-to-powerpoint", "/merge", "/compress", "/protect-pdf"]}
      uploadTitle="Drop your presentation here" description="Choose one .pptx file. You see the slides next."
      wrongKind="isn't a .pptx file. Save older .ppt files as .pptx first" failed="This presentation couldn't be read. It may be damaged, or locked with a password."
      tip="Check every slide. Charts, diagrams and special shapes may be missing."
      read={async (file) => {
        const { width, height, slides } = await readSlides(file);
        if (slides.length === 0) throw new ReadableError("This presentation has no visible slides.");
        return { html: slides.join("\n"), fixed: { width, height }, facts: [{ label: "Slides", value: slides.length }] };
      }}
    />
  );
}
