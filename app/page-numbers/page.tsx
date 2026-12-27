"use client";

import { Move } from "lucide-react";
import { useState } from "react";
import Button from "../components/ui/Button";
import { Choices, NumberField, Slider } from "../components/ui/Controls";
import FileNameField from "../components/ui/FileNameField";
import DocumentPane, { DocumentPage } from "../components/workspace/DocumentPane";
import FinishedView from "../components/workspace/FinishedView";
import PdfStart from "../components/workspace/PdfStart";
import Stamp from "../components/workspace/Stamp";
import { ActionBar, Fact, PanelTitle, SaveButton, Tip, WorkArea, secondAction } from "../components/workspace/Workspace";
import { loadForSaving, measureText } from "../lib/browser";
import { count, pdfFileName } from "../lib/pageOrder";
import type { Point } from "../lib/pdf/geometry.ts";
import { addPageNumbers, formatPageNumber, type NumberFormat } from "../lib/pdf/stamps.ts";
import { findTool } from "../lib/tools";
import { useOnePdf, type PdfPage } from "../lib/useOnePdf";
import { useStampPosition } from "../lib/useStampPosition";
import PlacePicker, { type Place } from "./PlacePicker";

const TOOL = findTool("/page-numbers");
const STEPS = [
  { title: "Choose a file", text: "Pick it, or drop it on the page." },
  { title: "Choose place and style", text: "Pick a corner, or drag a number to where you want it." },
  { title: "Save", text: "You get a new PDF. Your original does not change." },
];
const QUESTIONS = [
  { title: "Is my file uploaded?", text: "No. The tool runs in your browser, so the file stays on your device." },
  { title: "Can I skip the cover?", text: "Yes. Choose the first page that gets a number. The pages before it stay clean." },
  { title: "Does it work with turned pages?", text: "Yes. Numbers stand upright on every page, also when a page was turned." },
];
/** Room between a number and the side of the page, in points. */
const EDGE = 36;

export default function PageNumbersPage() {
  const [format, setFormat] = useState<NumberFormat>("number");
  const [size, setSize] = useState(12);
  const [startPage, setStartPage] = useState(1);
  const [place, setPlace] = useState<Place>("bottom");
  const [dragged, setDragged] = useState<Point>({ x: 0.5, y: 0.96 });
  const pdf = useOnePdf({ suffix: "-numbered", wholePages: true, onClose: () => { setStartPage(1); setPlace("bottom"); } });
  const { source, pages, previews, saved, view } = pdf;

  const total = pages.length;
  const centerOf = (): Point => {
    if (place === "custom" || total === 0) return dragged;
    // The widest number decides, so every one stays inside the page.
    const half = measureText(formatPageNumber(format, total, total), size).width / 2;
    const side = Math.min(0.5, (EDGE + half) / pages[0].width);
    const x = place.endsWith("left") ? side : place.endsWith("right") ? 1 - side : 0.5;
    return { x, y: place.startsWith("top") ? 0.04 : 0.96 };
  };
  const center = centerOf();
  const handlers = useStampPosition(center, (next) => {
    setPlace("custom");
    setDragged(next);
  });

  if (!source) {
    return (
      <PdfStart
        tool={TOOL} pdf={pdf} intro="Number the pages of a PDF." description="Choose one file. You pick the place and style next."
        steps={STEPS} questions={QUESTIONS} next={["/watermark", "/merge", "/rotate", "/compress"]}
      />
    );
  }

  const isNumbered = (page: PdfPage) => page.index + 1 >= startPage;
  const numberOn = (page: PdfPage, scale: number, movable: boolean) => isNumbered(page) && (
    <Stamp
      text={formatPageNumber(format, page.index + 1, total)} name="Page number" center={center} size={size * scale}
      handlers={movable ? handlers : undefined} tabStop={page.id === view.currentPage?.id}
    />
  );
  const fileName = pdfFileName(pdf.name, "numbered-document");

  if (saved.finished) {
    return (
      <FinishedView
        tool={TOOL} {...saved.finished} fileName={fileName} contents={count(total, "page")}
        pages={pages.slice(0, 3).map((page) => ({ preview: previews[page.id], overlay: numberOn(page, 0.4, false) }))}
        onBack={saved.clear} onNewFile={pdf.close}
      />
    );
  }

  const numbered = pages.filter(isNumbered).length;
  const settings = (
    <>
      <div>
        <PanelTitle>Where</PanelTitle>
        <div className="mt-3"><PlacePicker value={place} onChange={setPlace} /></div>
      </div>
      <div className="flex flex-col gap-5">
        <PanelTitle>How they look</PanelTitle>
        <Choices
          label="Style" value={format} onChange={setFormat}
          options={(["number", "page_x", "x_of_y"] as const).map((value) => ({
            value, label: `${formatPageNumber(value, 1, total)}, ${formatPageNumber(value, 2, total)}, ${formatPageNumber(value, 3, total)}`,
          }))}
        />
        <Slider label="Size" min={8} max={36} value={size} onChange={setSize} />
      </div>
      <div>
        <PanelTitle>Your new PDF</PanelTitle>
        <div className="mt-3">
          <p aria-hidden className="mb-1.5 font-semibold">First page to number</p>
          <NumberField label="First page to number" min={1} max={total} value={startPage} onChange={(value) => setStartPage(Math.round(value))} />
        </div>
        <div className="mt-3"><FileNameField value={pdf.name} onChange={pdf.setName} /></div>
        <dl className="mt-3">
          <Fact label="With a number">{numbered}</Fact>
          <Fact label="Without">{total - numbered}</Fact>
        </dl>
      </div>
      <Tip icon={Move}>Drag a number on the page to put it anywhere. Every page follows.</Tip>
      <Button onClick={pdf.close} className="self-start md:hidden">Use another file</Button>
    </>
  );

  return (
    <WorkArea
      tool={TOOL} settings={settings} saving={saved.saving} quick={<PlacePicker small value={place} onChange={setPlace} />}
      actions={(
        <ActionBar name={`Numbers on ${numbered} of ${count(total, "page")}`} detail={<span className="max-md:hidden">Your original file does not change</span>}>
          <Button kind="bar-quiet" onClick={pdf.close} disabled={saved.saving} className={secondAction}>Use another file</Button>
          <SaveButton
            saving={saved.saving} progress={saved.progress}
            onClick={() => saved.save(async () => addPageNumbers(await loadForSaving(source.file), { format, size, startPage, center }))}
          >
            Save numbered PDF
          </SaveButton>
        </ActionBar>
      )}
    >
      <DocumentPane
        pdf={pdf} thumbnail={(page) => numberOn(page, 0.25, false)}
        renderPage={(page, scale) => (
          <DocumentPage page={page} scale={scale} pdf={source.pdf} preview={previews[page.id]}>{numberOn(page, scale, true)}</DocumentPage>
        )}
      />
    </WorkArea>
  );
}
