"use client";

import { useEffect, useRef, useState } from "react";
import OcrLanguages from "../components/workspace/OcrLanguages";
import TextTool from "../components/workspace/TextTool";
import { plain, type DocBlock } from "../lib/docs/blocks.ts";
import { isPdf } from "../lib/handedFiles";
import { drawImage, openImage } from "../lib/images/picture.ts";
import { READING_SIZE, paragraphText, startReading, textOfLine, type OcrLanguage, type OcrText, type Reader } from "../lib/ocr";
import { openPdf, renderPage } from "../lib/pdfjs";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose the language", text: "English, Bangla or both." },
  { title: "Choose a photo or scan", text: "A picture or a PDF. The text is read right away." },
  { title: "Copy or save", text: "Copy the text, or save it for Word, as Markdown or as plain text." },
];
const QUESTIONS = [
  { title: "Is my file uploaded?", text: "No. The text is read in your browser. Only the reading program is loaded from this website, once." },
  { title: "How do I get good results?", text: "Use a sharp, straight picture in even light. Handwriting is mostly not recognized." },
  { title: "Can I keep the pages as they look?", text: "Yes, with OCR PDF. It leaves your pages as they are and makes their text searchable." },
];

/** A line that stops early ends a paragraph. */
const FULL_LINE = 0.8;

function toBlocks(text: OcrText): DocBlock[] {
  return text.flatMap(({ lines }) => {
    const ends = lines.map((line) => line[line.length - 1].box.x + line[line.length - 1].box.width);
    const left = Math.min(...lines.map((line) => line[0].box.x));
    const right = Math.max(...ends);
    const paragraphs: string[][] = [[]];
    lines.forEach((line, index) => {
      paragraphs[paragraphs.length - 1].push(textOfLine(line));
      if (index < lines.length - 1 && ends[index] - left < (right - left) * FULL_LINE) paragraphs.push([]);
    });
    return paragraphs.map((part): DocBlock => ({ kind: "paragraph", spans: plain(paragraphText(part)) }));
  });
}

export default function DocumentOcrPage() {
  const [language, setLanguage] = useState<OcrLanguage>("eng");
  const reader = useRef<Reader | null>(null);
  const run = useRef(0);
  const stop = () => {
    run.current++;
    reader.current?.stop();
    reader.current = null;
  };
  useEffect(() => stop, []);

  const read = async (file: File, say: (words: string) => void) => {
    stop();
    const mine = run.current;
    say("Loading the reading program");
    const started = await startReading(language);
    if (mine !== run.current) {
      started.stop();
      return [];
    }
    reader.current = started;
    try {
      if (!isPdf(file)) {
        say(`Reading ${file.name}`);
        const image = await openImage(file);
        // Small pictures are read better when they are larger.
        const scale = Math.min(3, READING_SIZE / Math.max(image.naturalWidth, image.naturalHeight));
        const size = { width: Math.round(image.naturalWidth * scale), height: Math.round(image.naturalHeight * scale) };
        return toBlocks(await started.read(drawImage(image, { size, background: "#ffffff" })));
      }
      const pdf = await openPdf(file);
      try {
        const blocks: DocBlock[] = [];
        for (let number = 1; number <= pdf.numPages; number++) {
          say(`Reading page ${number} of ${pdf.numPages}`);
          const { width, height } = (await pdf.getPage(number)).getViewport({ scale: 1 });
          const { canvas } = await renderPage(pdf, number, READING_SIZE / Math.max(width, height));
          if (number > 1) blocks.push({ kind: "pageBreak" });
          blocks.push(...toBlocks(await started.read(canvas)));
        }
        return blocks;
      } finally {
        await pdf.loadingTask.destroy();
      }
    } finally {
      started.stop();
      if (reader.current === started) reader.current = null;
    }
  };

  return (
    <TextTool
      tool={findTool("/document-ocr")} intro="Turn a photo or scan into text you can use." steps={STEPS} questions={QUESTIONS}
      next={["/ocr-pdf", "/scan-to-pdf", "/convert-documents", "/extract-text"]} formats={["txt", "docx", "md"]}
      uploadTitle="Drop a photo or scan here" description="PDF, JPG, PNG, WebP or BMP." wrongKind="isn't a PDF or a picture"
      tip="Some words may be wrong. Check names and numbers before you rely on them."
      noText="No text was found. Check the language, or try a clearer picture." read={read} onCancel={stop}
    >
      <div className="max-w-md"><OcrLanguages value={language} onChange={setLanguage} /></div>
    </TextTool>
  );
}
