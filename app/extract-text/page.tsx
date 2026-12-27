"use client";

import TextTool from "../components/workspace/TextTool";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose a file", text: "A PDF, Word, text, Markdown or HTML file." },
  { title: "Read the text", text: "You see all its words, without fonts and pictures." },
  { title: "Copy or save", text: "Copy the text, or save it as a .txt file." },
];
const QUESTIONS = [
  { title: "Is my file uploaded?", text: "No. The tool runs in your browser, so the file stays on your device." },
  { title: "What about scans and photos?", text: "Those are pictures of text. Use Document OCR for them." },
  { title: "Is anything left out?", text: "Pictures, and page numbers at the edge of PDF pages. Headers and footers of Word files are left out too." },
];

export default function ExtractTextPage() {
  return (
    <TextTool
      tool={findTool("/extract-text")} intro="Copy the words out of a file." steps={STEPS} questions={QUESTIONS}
      next={["/convert-documents", "/compare-documents", "/pdf-to-markdown", "/pdf-to-word"]} formats={["txt"]}
      uploadTitle="Drop your file here" description="PDF, Word (.docx), text, Markdown or HTML." wrongKind="isn't a PDF, .docx, .txt, .md or .html file"
      tip="Only the words are kept. Use Convert documents to keep headings and tables."
    />
  );
}
