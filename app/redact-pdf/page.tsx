"use client";

import { MousePointer2, SquareDashed, Trash2, type LucideIcon } from "lucide-react";
import { useCallback, useState } from "react";
import AnnotationLayer from "../components/markup/AnnotationLayer";
import { ItemSettings, QuickSettings } from "../components/markup/ItemSettings";
import PageCanvas, { type NewAnnotation, type SelectionAction, type ToolStyle } from "../components/markup/PageCanvas";
import { useMarkup } from "../components/markup/useMarkup";
import Button, { IconButton } from "../components/ui/Button";
import { Colors } from "../components/ui/Controls";
import FileNameField from "../components/ui/FileNameField";
import { useUsage } from "../components/UsageProvider";
import DocumentPane from "../components/workspace/DocumentPane";
import FinishedView from "../components/workspace/FinishedView";
import LimitDialog, { FreeFilesNote } from "../components/workspace/LimitDialog";
import PdfStart from "../components/workspace/PdfStart";
import { ActionBar, PanelTitle, SaveButton, Warning, WorkArea, secondAction } from "../components/workspace/Workspace";
import { redactPdf } from "../lib/pagePictures";
import { count, pdfFileName } from "../lib/pageOrder";
import { findTool } from "../lib/tools";
import { useOnePdf, type PdfPage } from "../lib/useOnePdf";

const TOOL = findTool("/redact-pdf");
const STYLE: ToolStyle = { drawColor: "#000000", textColor: "#000000", fontSize: 16, strokeWidth: 0 };

const STEPS = [
  { title: "Choose a file", text: "Pick it, or drop it on the page." },
  { title: "Mark what should go", text: "Drag over names, numbers or pictures on any page." },
  { title: "Save", text: "You get a new PDF without them. Your original does not change." },
];
const QUESTIONS = [
  { title: "Is it really gone?", text: "Yes. What you mark is deleted from the new file. It is not just covered with a box." },
  { title: "Can I still select the other text?", text: "No. Every page becomes a picture, so that nothing hidden stays behind." },
  { title: "Is my file uploaded?", text: "No. The tool runs in your browser, so the file stays on your device." },
];

type Mode = "cover" | "select";
const MODES: { id: Mode; label: string; icon: LucideIcon }[] = [
  { id: "cover", label: "Mark", icon: SquareDashed },
  { id: "select", label: "Select", icon: MousePointer2 },
];

export default function RedactPage() {
  const markup = useMarkup();
  const { selected, select: selectArea, add, act, clearSelection } = markup;
  const [mode, setMode] = useState<Mode>("cover");
  const [color, setColor] = useState("#000000");
  const { enforce, consume } = useUsage();
  const pdf = useOnePdf({
    suffix: "-redacted", forEditing: false,
    onOpen: (pages, documentId) => markup.load(pages.map(({ index, ...page }) => ({ ...page, source: { kind: "pdf", documentId, index }, annotations: [] }))),
    onClose: () => { markup.load([]); setMode("cover"); },
  });
  const { source, pages, previews, saved, view } = pdf;
  const { focus, setCurrentId } = view;

  const select = useCallback((page: string, id: string | null) => {
    selectArea(page, id);
    if (!id) return;
    setCurrentId(page);
    setMode("select");
  }, [selectArea, setCurrentId]);

  // Marking usually takes several areas, so that stays on.
  const addArea = useCallback(
    (page: string, area: NewAnnotation) => add(page, { ...area, color, fillColor: color }),
    [add, color],
  );
  const actOnSelection = useCallback((action: SelectionAction) => {
    act(action);
    focus();
  }, [act, focus]);
  const noPicture = useCallback(() => {}, []);

  if (!source) {
    return (
      <PdfStart
        tool={TOOL} pdf={pdf} intro="Remove private details for good." description="Choose one file. You mark what should go next."
        steps={STEPS} questions={QUESTIONS} next={["/protect-pdf", "/compress", "/sign-pdf", "/split"]}
      />
    );
  }

  const areas = markup.pages.flatMap((page, index) => page.annotations.map((area) => ({ area, page, number: index + 1 })));
  const markedPages = new Set(areas.map(({ page }) => page.id)).size;
  const areasOn = (page: PdfPage) => markup.pages[page.index].annotations;
  const thumbnail = (page: PdfPage) => areasOn(page).length > 0
    && <AnnotationLayer page={page} annotations={areasOn(page)} scale={260 / page.width} />;
  const fileName = pdfFileName(pdf.name, "redacted-document");

  if (saved.finished) {
    return (
      <FinishedView
        tool={TOOL} {...saved.finished} fileName={fileName} contents={count(pages.length, "page")}
        pages={pages.slice(0, 3).map((page) => ({ preview: previews[page.id], overlay: thumbnail(page) }))}
        onBack={saved.clear} onNewFile={pdf.close}
      >
        <Warning>
          <strong className="font-semibold">Check each page before you share it.</strong> The marked areas were removed. Every page is now a
          picture, so text in this copy can&apos;t be selected or searched.
        </Warning>
      </FinishedView>
    );
  }

  const chooseMode = (next: Mode) => {
    setMode(next);
    clearSelection();
  };
  const current = view.currentPage ?? pages[0];
  const markMiddle = () => {
    const width = Math.min(200, current.width / 2);
    select(current.id, add(current.id, {
      type: "cover", x: (current.width - width) / 2, y: current.height / 2 - 20, width, height: 40, color, fillColor: color,
    }));
    focus();
  };
  const redact = () => {
    if (!enforce(1)) return;
    void saved.save(async (report) => {
      const bytes = await redactPdf(source.file, markup.pages.map((page) => page.annotations), report);
      consume(1);
      return bytes;
    });
  };

  const modeButtons = (
    <div role="group" aria-label="What the pointer does" className="flex rounded-xl bg-canvas p-1 lg:border lg:border-line lg:bg-surface">
      {MODES.map(({ id, label, icon: Icon }) => (
        <button
          key={id} type="button" aria-pressed={mode === id} onClick={() => chooseMode(id)}
          className="flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg px-4 font-semibold hover:bg-tint aria-pressed:bg-tip! aria-pressed:text-on-tip"
        >
          <Icon aria-hidden className="size-[18px]" />{label}
        </button>
      ))}
    </div>
  );
  const item = selected && { item: selected, name: "Marked area", solid: true, onChange: markup.changeSelected, onAction: actOnSelection };

  const fileSettings = (
    <>
      <div className="flex flex-col gap-2.5">
        <PanelTitle>Your new PDF</PanelTitle>
        <FileNameField value={pdf.name} onChange={pdf.setName} />
        <FreeFilesNote />
      </div>
      <Button onClick={pdf.close} className="self-start md:hidden">Use another file</Button>
    </>
  );
  const settings = item ? (
    <>
      <ItemSettings key={item.item.id} {...item} />
      <Button kind="danger" icon={Trash2} onClick={() => actOnSelection("delete")} className="self-start">Remove this mark</Button>
    </>
  ) : (
    <>
      <div>
        <PanelTitle>What to remove</PanelTitle>
        {areas.length === 0
          ? <p className="mt-2 text-muted">Drag over anything you want to remove.</p>
          : (
            <ul className="mt-2 max-h-64 divide-y divide-line overflow-y-auto border-y border-line">
              {areas.map(({ area, page, number }, index) => (
                <li key={area.id} className="flex items-center">
                  <button
                    type="button" onClick={() => { view.showPage(page.id); select(page.id, area.id); focus(); }}
                    className="flex min-h-11 flex-1 items-center gap-2.5 px-2 text-left hover:bg-tint"
                  >
                    <span aria-hidden className="size-4 rounded border border-control" style={{ background: area.fillColor }} />
                    <span className="font-medium">Area {index + 1}</span><span className="text-sm text-muted">Page {number}</span>
                  </button>
                  <IconButton label={`Remove area ${index + 1}`} icon={Trash2} onClick={() => markup.remove(page.id, area.id)} className="text-danger" />
                </li>
              ))}
            </ul>
          )}
        <Button onClick={markMiddle} className="mt-4">Mark the middle of page {view.position + 1}</Button>
      </div>
      <Colors label="Color of new marks" value={color} onChange={setColor} />
      <Warning>Every page becomes a picture, so its text can no longer be selected or searched.</Warning>
      {fileSettings}
    </>
  );

  return (
    <WorkArea
      tool={TOOL} history={markup.history} settings={settings} saving={saved.saving}
      quick={item ? <QuickSettings {...item} /> : (
        <>
          {modeButtons}
          <p className="text-sm text-muted">{mode === "cover" ? "Drag over what should go. Choose Select to scroll." : "Tap a mark to move or resize it."}</p>
        </>
      )}
      actions={(
        <>
          <ActionBar
            name={areas.length ? `${count(areas.length, "area")} on ${count(markedPages, "page")}` : "Nothing marked yet"}
            detail={areas.length ? <span className="max-md:hidden">Your original file does not change</span> : "Mark at least one area"}
          >
            <Button kind="bar-quiet" onClick={pdf.close} disabled={saved.saving} className={secondAction}>Use another file</Button>
            <SaveButton saving={saved.saving} progress={saved.progress} disabled={areas.length === 0} onClick={redact}>Remove and save</SaveButton>
          </ActionBar>
          <p role="status" className="sr-only">{selected && "Marked area selected. Arrow keys move it, Delete removes it."}</p>
          <LimitDialog />
        </>
      )}
    >
      <DocumentPane
        pdf={pdf} bar={modeButtons} onKeyDown={markup.onKeyDown} onPressBeside={clearSelection} thumbnail={thumbnail}
        note={(page) => (areasOn(page).length ? count(areasOn(page).length, "area") : "")}
        renderPage={(page, scale) => (
          <PageCanvas
            page={markup.pages[page.index]} number={page.index + 1} pdf={source.pdf} preview={previews[page.id]} scale={scale}
            tool={mode} toolStyle={STYLE} selectedId={markup.selectedOn(page.id)}
            onSelect={select} onAdd={addArea} onReplace={markup.replace} onPickImage={noPicture} onAction={actOnSelection}
          />
        )}
      />
    </WorkArea>
  );
}
