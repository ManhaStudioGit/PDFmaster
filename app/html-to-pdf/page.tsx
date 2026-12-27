"use client";

import PrintTool from "../components/workspace/PrintTool";
import { readText } from "../lib/docs/readDocument";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose a saved web page", text: "Pick an .html file, or drop it on the page." },
  { title: "Check the preview", text: "Choose the paper and how large everything is." },
  { title: "Save", text: "Your browser writes the PDF." },
];
const QUESTIONS = [
  { title: "Can I type a web address?", text: "Not here. Open the page in your browser, press Ctrl or Cmd with P, and choose Save as PDF." },
  { title: "Why are pictures missing?", text: "The tool loads nothing from the web, to keep your file private. Pictures and styles inside the file do show." },
  { title: "Is my file uploaded?", text: "No. The tool runs in your browser, so the file stays on your device. Scripts in it are not run." },
];

export default function HtmlToPdfPage() {
  return (
    <PrintTool
      tool={findTool("/html-to-pdf")} intro="Turn a saved web page into a PDF." steps={STEPS} questions={QUESTIONS}
      next={["/word-to-pdf", "/merge", "/compress", "/convert-documents"]}
      uploadTitle="Drop your HTML file here" description="Choose one .html file. You see the pages next."
      wrongKind="isn't an HTML file" failed="This web page couldn't be read."
      tip="Scripts are not run, and pictures from the web are not loaded."
      read={async (file) => {
        const html = await readText(file);
        const page = new DOMParser().parseFromString(html, "text/html");
        const outside = [...page.querySelectorAll("img[src], link[rel=stylesheet][href]")]
          .filter((element) => !/^data:/i.test(element.getAttribute("src") ?? element.getAttribute("href") ?? "")).length;
        return {
          html: /<html[\s>]|<head[\s>]|<!doctype/i.test(html) ? html : `<!doctype html><html><head></head><body>${html}</body></html>`,
          note: outside > 0 ? `${outside === 1 ? "1 picture or style is" : `${outside} pictures and styles are`} not in the file itself, so the page can look different.` : undefined,
        };
      }}
    />
  );
}
