"use client";

import { Info, Maximize, ScanSearch } from "lucide-react";
import { useState } from "react";
import Button from "../components/ui/Button";
import { Choices, NumberField, Switch } from "../components/ui/Controls";
import FileNameField from "../components/ui/FileNameField";
import CropFrame from "../components/workspace/CropFrame";
import { DocumentPage } from "../components/workspace/DocumentPane";
import FinishedView from "../components/workspace/FinishedView";
import OnePagePane from "../components/workspace/OnePagePane";
import PdfStart from "../components/workspace/PdfStart";
import { ActionBar, Fact, PanelTitle, SaveButton, Tip, Warning, WorkArea, secondAction } from "../components/workspace/Workspace";
import { loadForSaving } from "../lib/browser";
import { WHOLE } from "../lib/cropBox.ts";
import { contentBox, pixelsOf } from "../lib/findContent";
import { cropToPictures } from "../lib/pagePictures";
import { count, pdfFileName } from "../lib/pageOrder";
import { cropPages } from "../lib/pdf/crop.ts";
import type { Box } from "../lib/pdf/geometry.ts";
import { findTool } from "../lib/tools";
import { useHistory } from "../lib/useHistory";
import { useOnePdf, type PdfPage } from "../lib/useOnePdf";

const TOOL = findTool("/crop-pdf");
const STEPS = [
  { title: "Choose a file", text: "Pick it, or drop it on the page." },
  { title: "Place the frame", text: "Drag its corners, type margins, or let the tool find the edges." },
  { title: "Save", text: "You get a new PDF. Your original does not change." },
];
const QUESTIONS = [
  { title: "Is my file uploaded?", text: "No. The tool runs in your browser, so the file stays on your device." },
  { title: "Is the rest deleted?", text: "Normally it is only hidden, as in other PDF programs. Switch on \"Delete what is cut away\" to remove it for good." },
  { title: "Can pages differ?", text: "Yes. Use one frame for all pages, or give single pages their own." },
];
const MM = 25.4 / 72;
/** The frame for all pages, and pages with their own. */
type Frames = { all: Box; own: Record<string, Box> };
const NOTHING: Frames = { all: WHOLE, own: {} };
type Side = "Top" | "Bottom" | "Left" | "Right";

const isWhole = (box: Box) => box.width > 0.999 && box.height > 0.999;

export default function CropPdfPage() {
  const history = useHistory<Frames>(NOTHING);
  const frames = history.value;
  const [scope, setScope] = useState<"all" | "one">("all");
  /** The frame while it is being dragged. */
  const [draft, setDraft] = useState<Box | null>(null);
  const [forGood, setForGood] = useState(false);
  const pdf = useOnePdf({
    suffix: "-cropped", wholePages: true,
    onOpen: () => { history.reset(NOTHING); setScope("all"); setDraft(null); setForGood(false); },
  });
  const { source, pages, previews, saved, view } = pdf;

  if (!source) {
    return (
      <PdfStart
        tool={TOOL} pdf={pdf} intro="Cut away the edges of your pages." description="Choose one file. You place the frame next."
        steps={STEPS} questions={QUESTIONS} next={["/rotate", "/organize-pdf", "/page-numbers", "/compress"]}
      />
    );
  }

  const fileName = pdfFileName(pdf.name, "cropped-document");
  const boxOf = (page: PdfPage) => frames.own[page.id] ?? frames.all;
  const current = view.currentPage ?? pages[0];
  const box = draft ?? boxOf(current);
  const cropped = pages.filter((page) => !isWhole(boxOf(page))).length;

  if (saved.finished) {
    return (
      <FinishedView tool={TOOL} {...saved.finished} fileName={fileName} contents={count(pages.length, "page")} pages={[]} onBack={saved.clear} onNewFile={pdf.close}>
        <p className="text-muted">
          {forGood ? "What you cut away is gone. The pages are pictures now, so their text can't be selected." : "What you cut away is hidden, not deleted. Some programs can bring it back."}
        </p>
      </FinishedView>
    );
  }

  const setBox = (next: Box) => {
    setDraft(null);
    history.change((prev) => (scope === "one" ? { ...prev, own: { ...prev.own, [current.id]: next } } : { all: next, own: {} }));
  };
  const findEdges = async () => {
    const targets = scope === "one" ? [current] : pages;
    const found = await Promise.all(targets.map(async (page) => {
      const preview = previews[page.id];
      return [page.id, preview ? contentBox(await pixelsOf(preview.url)) : WHOLE] as const;
    }));
    history.change((prev) => (scope === "one" ? { ...prev, own: { ...prev.own, ...Object.fromEntries(found) } } : { all: WHOLE, own: Object.fromEntries(found) }));
  };

  const margins: Record<Side, number> = {
    Top: box.y * current.height, Bottom: (1 - box.y - box.height) * current.height,
    Left: box.x * current.width, Right: (1 - box.x - box.width) * current.width,
  };
  const setMargin = (side: Side, mm: number) => {
    const next = { ...margins, [side]: mm / MM };
    const x = next.Left / current.width;
    const y = next.Top / current.height;
    const width = 1 - x - next.Right / current.width;
    const height = 1 - y - next.Bottom / current.height;
    if (width >= 0.02 && height >= 0.02) setBox({ x, y, width, height });
  };
  const allDrawn = pages.every((page) => previews[page.id]);

  const settings = (
    <>
      <div className="flex flex-col gap-4">
        <PanelTitle>Cut</PanelTitle>
        <Choices
          label="Use this frame for" hideLabel columns={2} value={scope} onChange={setScope}
          options={[{ value: "all", label: "All pages" }, { value: "one", label: "This page" }]}
        />
        <div className="grid grid-cols-2 gap-3">
          {(Object.keys(margins) as Side[]).map((side) => (
            <div key={side}>
              <span aria-hidden className="mb-1.5 block text-sm font-semibold">{side}</span>
              <NumberField
                label={`${side}, in millimeters`} suffix="mm" min={0} max={2000}
                value={Math.round(margins[side] * MM * 10) / 10} onChange={(value) => setMargin(side, value)}
              />
            </div>
          ))}
        </div>
        <Button icon={ScanSearch} onClick={() => void findEdges()} disabled={!allDrawn}>{allDrawn ? "Find the edges" : "Reading the pages"}</Button>
        <Button icon={Maximize} onClick={() => setBox(WHOLE)} disabled={isWhole(box)}>Show the whole page</Button>
      </div>
      <div>
        <Switch label="Delete what is cut away" hint="Pages become pictures" checked={forGood} onChange={setForGood} />
        <div className="mt-3">
          {forGood
            ? <Warning>Text can&apos;t be selected or searched afterwards.</Warning>
            : <Tip icon={Info}>The cut parts are hidden but stay in the file. Don&apos;t use this to remove private details.</Tip>}
        </div>
      </div>
      <div>
        <PanelTitle>Your new PDF</PanelTitle>
        <div className="mt-3"><FileNameField value={pdf.name} onChange={pdf.setName} /></div>
        <dl className="mt-3">
          <Fact label="This page">{Math.round(current.width * box.width * MM)} × {Math.round(current.height * box.height * MM)} mm</Fact>
          <Fact label="Cropped">{cropped} of {count(pages.length, "page")}</Fact>
        </dl>
      </div>
      <Button onClick={pdf.close} className="self-start md:hidden">Use another file</Button>
    </>
  );

  return (
    <WorkArea
      tool={TOOL} history={history} settings={settings} settingsBelow saving={saved.saving}
      actions={(
        <ActionBar
          name={cropped ? `${cropped} of ${count(pages.length, "page")} cropped` : "Nothing cut yet"}
          detail={<span className="max-md:hidden">Your original file does not change</span>}
        >
          <Button kind="bar-quiet" onClick={pdf.close} disabled={saved.saving} className={secondAction}>Use another file</Button>
          <SaveButton
            saving={saved.saving} progress={saved.progress} disabled={cropped === 0}
            onClick={() => saved.save(async (report) => {
              const boxes = pages.map(boxOf);
              return forGood ? cropToPictures(source.file, boxes, report) : cropPages(await loadForSaving(source.file), boxes);
            })}
          >
            Save PDF
          </SaveButton>
        </ActionBar>
      )}
    >
      <OnePagePane pdf={pdf} rail note={(page) => (isWhole(boxOf(page)) ? "" : "cropped")}>
        {(page, scale) => (
          <div className="relative p-4">
            <DocumentPage key={page.id} page={page} scale={scale * 0.95} pdf={source.pdf} preview={previews[page.id]} />
            <div className="absolute inset-4"><CropFrame box={box} onChange={setDraft} onDone={setBox} /></div>
          </div>
        )}
      </OnePagePane>
    </WorkArea>
  );
}
