"use client";

import { Info } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import OcrLanguages from "../components/workspace/OcrLanguages";
import PagesTool from "../components/workspace/PagesTool";
import { Tip, Warning } from "../components/workspace/Workspace";
import { loadForSaving } from "../lib/browser";
import { READING_SIZE, startReading, type OcrLanguage, type Reader } from "../lib/ocr";
import { count } from "../lib/pageOrder";
import { addEmptyFont, addHiddenText } from "../lib/pdf/hiddenText.ts";
import { ReadableError } from "../lib/pdfErrors";
import { renderPage } from "../lib/pdfjs";
import { findTool } from "../lib/tools";
import { readPieces } from "../lib/wordFile";

const STEPS = [
  { title: "Choose a scan", text: "Pick a PDF that was scanned or photographed." },
  { title: "Choose the language", text: "English, Bangla or both. Pages that already have text are skipped." },
  { title: "Save", text: "The pages look the same, but now you can search and copy the text." },
];
const QUESTIONS = [
  { title: "Is my file uploaded?", text: "No. The text is read in your browser. Only the reading program is loaded from this website, once." },
  { title: "How long does it take?", text: "A few seconds for each page. The first time takes longer, because the program loads first." },
  { title: "Is everything right?", text: "Not always. Clear, straight scans work best. Handwriting is mostly not recognized." },
];

export default function OcrPdfPage() {
  const [language, setLanguage] = useState<OcrLanguage>("eng");
  const [result, setResult] = useState<{ words: number; skipped: number[] } | null>(null);
  const reader = useRef<Reader | null>(null);
  const run = useRef(0);
  const stop = () => {
    run.current++;
    reader.current?.stop();
    reader.current = null;
  };
  useEffect(() => stop, []);

  return (
    <PagesTool
      tool={findTool("/ocr-pdf")} intro="Search and copy the text in scanned pages." description="Choose one file. You pick the language next."
      steps={STEPS} questions={QUESTIONS} next={["/pdf-to-word", "/pdf-to-markdown", "/document-ocr", "/compress"]} suffix="-searchable" forEditing start="all"
      words={{
        title: "Pages to read", chosen: "to read", yes: "Read", no: "Stays as it is", all: "Choose all", none: "Choose none",
        choose: "Read this page", skip: "Leave this page out",
      }}
      outcome={(chosen, pageCount) => ({
        contents: count(pageCount, "page"), ending: ".pdf", button: `Read ${count(chosen.length, "page")}`,
        summary: `${count(chosen.length, "page")} to read`, missing: chosen.length === 0 ? "Choose at least one page" : undefined,
      })}
      make={async ({ file, pdf, chosen }, report) => {
        const mine = ++run.current;
        const started = await startReading(language);
        // It may have been stopped while the program was loading.
        if (mine !== run.current) {
          started.stop();
          return null;
        }
        reader.current = started;
        try {
          const doc = await loadForSaving(file);
          const font = addEmptyFont(doc);
          const skipped: number[] = [];
          let words = 0;
          for (const [done, index] of chosen.entries()) {
            report(done + 1, chosen.length);
            const pieces = await readPieces(pdf, index + 1);
            if (pieces.reduce((sum, piece) => sum + piece.text.trim().length, 0) > 20) {
              skipped.push(index + 1);
              continue;
            }
            const size = (await pdf.getPage(index + 1)).getViewport({ scale: 1 });
            const scale = READING_SIZE / Math.max(size.width, size.height);
            const { canvas } = await renderPage(pdf, index + 1, scale);
            const found = (await started.read(canvas)).flatMap((paragraph) => paragraph.lines.flat());
            words += found.length;
            addHiddenText(doc.getPage(index), font, found.map(({ text, box, baseline }) => ({
              text, baseline: baseline / scale,
              box: { x: box.x / scale, y: box.y / scale, width: box.width / scale, height: box.height / scale },
            })));
          }
          if (skipped.length === chosen.length) throw new ReadableError("These pages already have text that can be searched. There is nothing to read.");
          if (words === 0) throw new ReadableError("No text was found on these pages. Check the language, or try a clearer scan.");
          setResult({ words, skipped });
          return await doc.save();
        } finally {
          started.stop();
          if (reader.current === started) reader.current = null;
        }
      }}
      onStop={stop}
      failed="The text couldn't be read. Check your connection the first time you use this tool, because the reading program has to load."
      note={() => result && (
        <>
          <p>{count(result.words, "word")} found.{result.skipped.length > 0 && ` ${count(result.skipped.length, "page")} already had text and stayed as they were.`}</p>
          <Warning>Some words may be wrong. Check names and numbers before you rely on them.</Warning>
        </>
      )}
    >
      <OcrLanguages value={language} onChange={setLanguage} />
      <Tip icon={Info}>The pages keep their look. The text lies on top, where you can&apos;t see it.</Tip>
    </PagesTool>
  );
}
