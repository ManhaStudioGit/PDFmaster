"use client";

import { Info } from "lucide-react";
import PagesTool from "../components/workspace/PagesTool";
import { Tip } from "../components/workspace/Workspace";
import { pagesToSlides } from "../lib/pagePictures";
import { count } from "../lib/pageOrder";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose a file", text: "Pick it, or drop it on the page." },
  { title: "Choose the pages", text: "Take all of them, or only the ones you need." },
  { title: "Save", text: "You get a .pptx file with one page on each slide." },
];
const QUESTIONS = [
  { title: "Is my file uploaded?", text: "No. The tool runs in your browser, so the file stays on your device." },
  { title: "Can I change the text on the slides?", text: "No. Each page is a picture, so it looks exactly as in the PDF. You can add your own text and notes on top." },
  { title: "Where does it open?", text: "In PowerPoint, Google Slides, Keynote and LibreOffice." },
];

export default function PdfToPowerPointPage() {
  return (
    <PagesTool
      tool={findTool("/pdf-to-powerpoint")} intro="Show the pages of a PDF as slides." description="Choose one file. You pick the pages next."
      steps={STEPS} questions={QUESTIONS} next={["/powerpoint-to-pdf", "/pdf-to-jpg", "/pdf-to-word", "/extract-pages"]} start="all"
      words={{
        title: "Pages to use", chosen: "chosen", yes: "Slide", no: "Left out", all: "Choose all", none: "Choose none",
        choose: "Use this page", skip: "Leave this page out",
      }}
      outcome={(chosen, pageCount) => ({
        kind: "presentation", contents: count(chosen.length, "slide"), ending: ".pptx", button: `Save ${count(chosen.length, "slide")}`,
        summary: `${chosen.length} of ${count(pageCount, "page")} chosen`, missing: chosen.length === 0 ? "Choose at least one page" : undefined,
      })}
      make={({ file, chosen }, report) => pagesToSlides(file, chosen, report)}
      failed="The presentation couldn't be made. The PDF may be too large for this device."
    >
      <Tip icon={Info}>Each slide is a picture of its page, so the text can&apos;t be changed.</Tip>
    </PagesTool>
  );
}
