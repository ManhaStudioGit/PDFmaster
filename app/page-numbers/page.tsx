"use client";

import { Hash } from "lucide-react";
import { useState } from "react";
import Button from "../components/ui/Button";
import { Choices, NumberField, Slider } from "../components/ui/Controls";
import FileNameField from "../components/ui/FileNameField";
import DocumentPane, { DocumentPage } from "../components/workspace/DocumentPane";
import FinishedView from "../components/workspace/FinishedView";
import PdfUpload from "../components/workspace/PdfUpload";
import Stamp from "../components/workspace/Stamp";
import { ActionBar, PanelTitle, SaveButton, WorkArea, Workspace, secondAction } from "../components/workspace/Workspace";
import { loadForSaving, measureText } from "../lib/browser";
import { count, pdfFileName } from "../lib/pageOrder";
import type { Point } from "../lib/pdf/geometry.ts";
import { addPageNumbers, formatPageNumber, type NumberFormat } from "../lib/pdf/stamps.ts";
import { findTool } from "../lib/tools";
import { useOnePdf, type PdfPage } from "../lib/useOnePdf";
import { useStampPosition } from "../lib/useStampPosition";

const TOOL = findTool("/page-numbers");
/** Room between a number and the side of the page, in points. */
const EDGE = 36;

type Place = "top-left" | "top" | "top-right" | "bottom-left" | "bottom" | "bottom-right" | "custom";
const PLACES: { value: Place; label: string }[] = [
  { value: "top-left", label: "Top left" }, { value: "top", label: "Top" }, { value: "top-right", label: "Top right" },
  { value: "bottom-left", label: "Bottom left" }, { value: "bottom", label: "Bottom" }, { value: "bottom-right", label: "Bottom right" },
];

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
    return <PdfUpload tool={TOOL} pdf={pdf} title="Drop a PDF to number" description="Choose where the numbers go and how they look." />;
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
      <Workspace tool={TOOL}>
        <FinishedView
          tool={TOOL} {...saved.finished} fileName={fileName} contents={count(total, "page")}
          pages={pages.slice(0, 3).map((page) => ({ preview: previews[page.id], overlay: numberOn(page, 0.4, false) }))}
          onBack={saved.clear} onNewFile={pdf.close}
        />
      </Workspace>
    );
  }

  const placeChoice = (hideLabel: boolean) => <Choices label="Place" hideLabel={hideLabel} columns={3} options={PLACES} value={place} onChange={setPlace} />;
  const settings = (
    <>
      <PanelTitle>Numbers</PanelTitle>
      <div>
        {placeChoice(false)}
        <p className="mt-2 text-sm text-muted">Or drag a number on the page. Every page follows.</p>
      </div>
      <Choices
        label="Style" value={format} onChange={setFormat}
        options={(["number", "page_x", "x_of_y"] as const).map((value) => ({
          value, label: `${formatPageNumber(value, 1, total)}, ${formatPageNumber(value, 2, total)}, ${formatPageNumber(value, 3, total)}`,
        }))}
      />
      <Slider label="Size" min={8} max={36} value={size} onChange={setSize} />
      <div>
        <p aria-hidden className="mb-1.5 text-sm font-semibold">First page to number</p>
        <NumberField label="First page to number" min={1} max={total} value={startPage} onChange={(value) => setStartPage(Math.round(value))} />
      </div>
      <FileNameField value={pdf.name} onChange={pdf.setName} />
      <Button onClick={pdf.close} className="self-start lg:hidden">Use another file</Button>
    </>
  );

  return (
    <WorkArea
      tool={TOOL} settings={settings} saving={saved.saving} quick={placeChoice(true)}
      actions={(
        <ActionBar name={source.file.name} detail={`Numbers on ${pages.filter(isNumbered).length} of ${count(total, "page")}`}>
          <Button kind="bar-quiet" onClick={pdf.close} disabled={saved.saving} className={secondAction}>Use another file</Button>
          <SaveButton
            icon={Hash} saving={saved.saving} progress={saved.progress}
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
