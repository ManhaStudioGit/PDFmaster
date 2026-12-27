"use client";

import { Info, Move } from "lucide-react";
import { useState } from "react";
import Button from "../components/ui/Button";
import { Slider, TextField } from "../components/ui/Controls";
import FileNameField from "../components/ui/FileNameField";
import DocumentPane, { DocumentPage } from "../components/workspace/DocumentPane";
import FinishedView from "../components/workspace/FinishedView";
import PdfStart from "../components/workspace/PdfStart";
import Stamp from "../components/workspace/Stamp";
import { ActionBar, PanelTitle, SaveButton, Tip, WorkArea, secondAction } from "../components/workspace/Workspace";
import { loadForSaving, rasterizeText } from "../lib/browser";
import { count, pdfFileName } from "../lib/pageOrder";
import type { Point } from "../lib/pdf/geometry.ts";
import { addWatermark } from "../lib/pdf/stamps.ts";
import { findTool } from "../lib/tools";
import { useOnePdf, type PdfPage } from "../lib/useOnePdf";
import { useStampPosition } from "../lib/useStampPosition";

const TOOL = findTool("/watermark");
const STEPS = [
  { title: "Choose a file", text: "Pick it, or drop it on the page." },
  { title: "Type the words", text: "Set the size, strength and angle, and drag them into place." },
  { title: "Save", text: "You get a new PDF. Your original does not change." },
];
const QUESTIONS = [
  { title: "Is my file uploaded?", text: "No. The tool runs in your browser, so the file stays on your device." },
  { title: "Can I still read the page?", text: "Yes. Choose how strong the words are. At a low strength the text below stays easy to read." },
  { title: "Does it protect my file?", text: "Not on its own. A watermark says what a file is, but someone with the right tool can take it off." },
];
const EXAMPLES = ["CONFIDENTIAL", "DRAFT", "COPY"];
const MIDDLE: Point = { x: 0.5, y: 0.5 };

export default function WatermarkPage() {
  const [text, setText] = useState("CONFIDENTIAL");
  const [size, setSize] = useState(50);
  const [strength, setStrength] = useState(30);
  const [angle, setAngle] = useState(-45);
  const [center, setCenter] = useState(MIDDLE);
  const handlers = useStampPosition(center, setCenter);
  const pdf = useOnePdf({ suffix: "-watermarked", wholePages: true, onClose: () => setCenter(MIDDLE) });
  const { source, pages, previews, saved, view } = pdf;

  if (!source) {
    return (
      <PdfStart
        tool={TOOL} pdf={pdf} intro="Put words across every page." description="Choose one file. You type the words next."
        steps={STEPS} questions={QUESTIONS} next={["/page-numbers", "/protect-pdf", "/sign-pdf", "/compress"]}
      />
    );
  }

  const empty = !text.trim();
  const mark = (page: PdfPage, scale: number, movable: boolean) => !empty && (
    <Stamp
      text={text} name="Watermark" bold center={center} size={size * scale} angle={angle} opacity={strength / 100}
      handlers={movable ? handlers : undefined} tabStop={page.id === view.currentPage?.id}
    />
  );
  const small = (page: PdfPage, width: number) => (
    <span className="absolute inset-0 overflow-hidden">{mark(page, width / page.width, false)}</span>
  );
  const fileName = pdfFileName(pdf.name, "watermarked-document");

  if (saved.finished) {
    return (
      <FinishedView
        tool={TOOL} {...saved.finished} fileName={fileName} contents={count(pages.length, "page")}
        pages={pages.slice(0, 3).map((page) => ({ preview: previews[page.id], overlay: small(page, 240) }))}
        onBack={saved.clear} onNewFile={pdf.close}
      />
    );
  }

  const settings = (
    <>
      <div className="flex flex-col gap-5">
        <PanelTitle>Words on every page</PanelTitle>
        <TextField label="Words" value={text} onChange={setText} />
        <ul aria-label="Often used" className="-mt-2 flex flex-wrap gap-2">
          {EXAMPLES.map((example) => (
            <li key={example}><Button aria-pressed={text === example} onClick={() => setText(example)} className="min-h-10 px-3 text-sm! aria-pressed:border-brand aria-pressed:bg-tint">{example}</Button></li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-5">
        <PanelTitle>How they look</PanelTitle>
        <Slider label="Size" min={20} max={150} value={size} onChange={setSize} />
        <Slider label="Strength" suffix="%" min={10} max={100} value={strength} onChange={setStrength} />
        <Slider label="Angle" suffix="°" min={-90} max={90} value={angle} onChange={setAngle} />
        <Button onClick={() => setCenter(MIDDLE)} disabled={center.x === 0.5 && center.y === 0.5}>Move to the middle</Button>
      </div>
      <div>
        <PanelTitle>Your new PDF</PanelTitle>
        <div className="mt-3"><FileNameField value={pdf.name} onChange={pdf.setName} /></div>
      </div>
      <Tip icon={Move}>Drag the words on the page to move them. Every page follows.</Tip>
      <Tip icon={Info}>A watermark tells people what a file is. It does not stop them from copying it.</Tip>
      <Button onClick={pdf.close} className="self-start md:hidden">Use another file</Button>
    </>
  );

  return (
    <WorkArea
      tool={TOOL} settings={settings} saving={saved.saving} quick={<TextField label="Words" hideLabel value={text} onChange={setText} />}
      actions={(
        <ActionBar
          name={empty ? "No watermark yet" : `Watermark on ${count(pages.length, "page")}`}
          detail={empty ? "Type some words first" : <span className="max-md:hidden">Your original file does not change</span>}
        >
          <Button kind="bar-quiet" onClick={pdf.close} disabled={saved.saving} className={secondAction}>Use another file</Button>
          <SaveButton
            saving={saved.saving} progress={saved.progress} disabled={empty}
            onClick={() => saved.save(async () => addWatermark(
              await loadForSaving(source.file), { text, size, center, opacity: strength / 100, radians: (angle * Math.PI) / 180 }, rasterizeText,
            ))}
          >
            Save watermarked PDF
          </SaveButton>
        </ActionBar>
      )}
    >
      <DocumentPane
        pdf={pdf} thumbnail={(page) => small(page, 110)}
        renderPage={(page, scale) => (
          <DocumentPage page={page} scale={scale} pdf={source.pdf} preview={previews[page.id]}>{mark(page, scale, true)}</DocumentPage>
        )}
      />
    </WorkArea>
  );
}
