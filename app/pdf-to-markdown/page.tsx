"use client";

import TextTool from "../components/workspace/TextTool";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose a file", text: "Pick it, or drop it on the page." },
  { title: "Read it through", text: "Headings, lists and paragraphs are found by their size and place." },
  { title: "Copy or save", text: "Copy the text, or save it as an .md file." },
];
const QUESTIONS = [
  { title: "Is my file uploaded?", text: "No. The tool runs in your browser, so the file stays on your device. No AI is used." },
  { title: "What gets lost?", text: "Pictures, colors and columns. Tables become plain lines, so use PDF to Excel for those." },
  { title: "What about scans?", text: "A scan is a picture without text. Make it readable with OCR PDF first." },
];

export default function PdfToMarkdownPage() {
  return (
    <TextTool
      tool={findTool("/pdf-to-markdown")} intro="Clean text with headings and lists, for notes and code." steps={STEPS} questions={QUESTIONS}
      next={["/pdf-to-word", "/pdf-to-excel", "/extract-text", "/convert-documents"]} formats={["md"]}
      uploadTitle="Drop your PDF here" description="Choose one file. You see the Markdown next." wrongKind="isn't a PDF"
      tip="Check the headings and lists. They are guessed from the size and place of the letters."
    />
  );
}
