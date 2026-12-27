"use client";

import TextTool from "../components/workspace/TextTool";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose a file", text: "A PDF, Word, text, Markdown or HTML file." },
  { title: "Choose what it becomes", text: "Word, Markdown, plain text or a web page, with a preview." },
  { title: "Save", text: "You get a new file. Your original does not change." },
];
const QUESTIONS = [
  { title: "Is my file uploaded?", text: "No. The tool runs in your browser, so the file stays on your device." },
  { title: "What is kept?", text: "Headings, paragraphs, lists, tables, links, bold and italic. Pictures go from Word to Word and web pages. Fonts and columns are not kept." },
  { title: "How do I make a PDF?", text: "Use Word to PDF or HTML to PDF. They keep the text and let you choose the paper." },
];

export default function ConvertDocumentsPage() {
  return (
    <TextTool
      tool={findTool("/convert-documents")} intro="Turn Word, text, Markdown and web pages into one another." steps={STEPS} questions={QUESTIONS}
      next={["/word-to-pdf", "/html-to-pdf", "/extract-text", "/compare-documents"]} formats={["docx", "md", "txt", "html"]}
      uploadTitle="Drop your document here" description="PDF, Word (.docx), text, Markdown or HTML." wrongKind="isn't a PDF, .docx, .txt, .md or .html file"
      tip="The new file has a simple, clean look. Fonts and columns are not kept."
    />
  );
}
