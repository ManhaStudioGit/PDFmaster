"use client";

import { CalendarDays, Copy, Info, MousePointerClick, Plus, Trash2 } from "lucide-react";
import { useCallback, useState } from "react";
import AnnotationLayer from "../components/markup/AnnotationLayer";
import { ItemSettings } from "../components/markup/ItemSettings";
import PageCanvas, { type SelectionAction, type ToolStyle } from "../components/markup/PageCanvas";
import { clearPictures } from "../components/markup/drawing";
import { useMarkup } from "../components/markup/useMarkup";
import Button, { IconButton } from "../components/ui/Button";
import FileNameField from "../components/ui/FileNameField";
import { useUsage } from "../components/UsageProvider";
import FinishedView from "../components/workspace/FinishedView";
import LimitDialog, { FreeFilesNote } from "../components/workspace/LimitDialog";
import OnePagePane from "../components/workspace/OnePagePane";
import PdfStart from "../components/workspace/PdfStart";
import { ActionBar, PanelTitle, SaveButton, Tip, WorkArea, secondAction } from "../components/workspace/Workspace";
import { loadForSaving } from "../lib/browser";
import { count, pdfFileName } from "../lib/pageOrder";
import { dataUrlToBytes } from "../lib/pdf/edit.ts";
import type { Point } from "../lib/pdf/geometry.ts";
import { addSignatures } from "../lib/pdf/stamps.ts";
import { findTool } from "../lib/tools";
import { useOnePdf, type PdfPage } from "../lib/useOnePdf";
import SignatureMaker, { FIRST_INK } from "./SignatureMaker";
import { plainWords, todaysDate, type SignaturePicture } from "./signature";

const TOOL = findTool("/sign-pdf");
const STEPS = [
  { title: "Choose a file", text: "Pick it, or drop it on the page." },
  { title: "Make your signature", text: "Draw it, type your name, or use a picture. Then place it on the page." },
  { title: "Save", text: "You get a signed copy. Your original does not change." },
];
const QUESTIONS = [
  { title: "Is my signature stored?", text: "No. It stays on this device and is gone when you close the tab." },
  { title: "What kind of signature is it?", text: "A picture of your signature. It is not a certificate from a trust service, which some contracts ask for." },
  { title: "Can I sign more than once?", text: "Yes. Place it on as many pages as you need, and add the date next to it." },
];
const STYLE: ToolStyle = { drawColor: "#000000", textColor: "#000000", fontSize: 16, strokeWidth: 0 };
/** Largest size of a new signature, in points. */
const NEW_SIZE = { width: 180, height: 90 };
const DATE_HEIGHT = 16;

export default function SignPage() {
  const markup = useMarkup();
  const { select: selectItem, add, act, clearSelection } = markup;
  const [signature, setSignature] = useState<SignaturePicture | null>(null);
  const [ink, setInk] = useState(FIRST_INK);
  /** On: the next press on a page puts the signature there. */
  const [placing, setPlacing] = useState(false);
  const { enforce, consume } = useUsage();
  const pdf = useOnePdf({
    suffix: "-signed", wholePages: true,
    onOpen: (pages, documentId) => markup.load(pages.map(({ index, ...page }) => ({ ...page, source: { kind: "pdf", documentId, index }, annotations: [] }))),
    onClose: () => {
      markup.load([]);
      setSignature(null);
      setPlacing(false);
      clearPictures();
    },
  });
  const { source, pages, previews, saved, view } = pdf;
  const { focus, setCurrentId } = view;

  const select = useCallback((page: string, id: string | null) => {
    selectItem(page, id);
    if (id) setCurrentId(page);
  }, [selectItem, setCurrentId]);

  const place = useCallback((page: string, point: Point) => {
    if (!signature) return;
    const scale = Math.min(NEW_SIZE.width / signature.width, NEW_SIZE.height / signature.height);
    const width = signature.width * scale;
    const height = signature.height * scale;
    select(page, add(page, { type: "image", imageData: signature.imageData, width, height, x: point.x - width / 2, y: point.y - height / 2 }));
    setPlacing(false);
    focus();
  }, [signature, add, select, focus]);

  const actOnSelection = useCallback((action: SelectionAction) => {
    act(action);
    focus();
  }, [act, focus]);
  const noShapes = useCallback(() => {}, []);

  if (!source) {
    return (
      <PdfStart
        tool={TOOL} pdf={pdf} intro="Put your signature on a page." description="Choose one file. You make your signature next."
        steps={STEPS} questions={QUESTIONS} next={["/protect-pdf", "/merge", "/compress", "/edit-pdf"]}
      />
    );
  }

  const placed = markup.pages.flatMap((page, pageIndex) => page.annotations.map((item) => ({ item, page, pageIndex })));
  // A date is a picture too, with its words as text.
  const signatures = placed.filter(({ item }) => !item.text);
  const signedPages = [...new Set(signatures.map(({ pageIndex }) => pageIndex))];
  const itemsOn = (page: PdfPage) => markup.pages[page.index].annotations;
  const thumbnail = (page: PdfPage) => itemsOn(page).length > 0
    && <AnnotationLayer page={page} annotations={itemsOn(page)} scale={260 / page.width} />;
  const fileName = pdfFileName(pdf.name, "signed-document");

  const changeSignature = (next: SignaturePicture | null) => {
    setSignature(next);
    setPlacing(next !== null);
    if (next) clearSelection();
  };

  if (saved.finished) {
    // Signed pages first, because those are what the person wants to see.
    const shown = [...pages].sort((a, b) => Number(itemsOn(b).length > 0) - Number(itemsOn(a).length > 0));
    return (
      <FinishedView
        tool={TOOL} {...saved.finished} fileName={fileName} contents={count(pages.length, "page")}
        pages={shown.slice(0, 3).map((page) => ({ preview: previews[page.id], overlay: thumbnail(page) }))}
        onBack={() => { changeSignature(null); saved.clear(); }} onNewFile={pdf.close}
      >
        <p className="text-muted">Your signature was added as a picture. It is not a certificate from a trust service.</p>
      </FinishedView>
    );
  }

  const current = view.currentPage ?? pages[0];
  // Turning the page keeps the choice, but only what is in view can be changed.
  const selected = markup.selectedOn(current.id) ? markup.selected : undefined;
  const sign = () => {
    if (!enforce(1)) return;
    void saved.save(async () => {
      // The same signature is stored once, however often it is used.
      const images = new Map(placed.map(({ item }) => [item.imageData!, dataUrlToBytes(item.imageData!)]));
      const bytes = await addSignatures(
        await loadForSaving(source.file),
        placed.map(({ item, pageIndex }) => ({ ...item, pageIndex, image: images.get(item.imageData!)! })),
      );
      consume(1);
      return bytes;
    });
  };
  const addDate = () => {
    if (!selected) return;
    const text = todaysDate();
    const date = plainWords(text, ink, DATE_HEIGHT);
    select(current.id, add(current.id, { type: "image", ...date, text, x: selected.x, y: Math.min(selected.y + selected.height + 6, current.height - DATE_HEIGHT) }));
    focus();
  };

  const name = selected?.text ? "Date" : "Signature";
  const itemTools = (
    <>
      <IconButton label={`Copy ${name.toLowerCase()}`} icon={Copy} onClick={() => actOnSelection("duplicate")} />
      <IconButton label="Add today's date" icon={CalendarDays} onClick={addDate} />
      <IconButton label={`Remove ${name.toLowerCase()}`} icon={Trash2} onClick={() => actOnSelection("delete")} />
    </>
  );

  const settings = (
    <>
      <div className="flex flex-col gap-4">
        <PanelTitle>Your signature</PanelTitle>
        <SignatureMaker color={ink} onColor={setInk} value={signature} onChange={changeSignature} />
        <Button
          kind={signature && signatures.length === 0 ? "primary" : "secondary"} icon={Plus} disabled={!signature} className="min-h-12"
          onClick={() => place(current.id, { x: current.width / 2, y: current.height * 0.75 })}
        >
          Place on this page
        </Button>
        {placing && signature && <Tip icon={MousePointerClick}>Or press on the page where it should go.</Tip>}
        <Tip icon={Info}>This is a picture of your signature. It is not a certificate from a trust service.</Tip>
      </div>
      {selected && (
        <div className="flex flex-col gap-5 border-t border-line pt-6">
          <ItemSettings key={selected.id} item={selected} name={`Selected ${name.toLowerCase()}`} buttons={false} onChange={markup.changeSelected} onAction={actOnSelection} />
        </div>
      )}
      <div className="flex flex-col gap-2.5 border-t border-line pt-6">
        <PanelTitle>Your new PDF</PanelTitle>
        <FileNameField value={pdf.name} onChange={pdf.setName} />
        <FreeFilesNote />
      </div>
      <Button onClick={pdf.close} className="self-start md:hidden">Use another file</Button>
    </>
  );

  return (
    <WorkArea
      tool={TOOL} history={markup.history} settings={settings} settingsBelow saving={saved.saving}
      actions={(
        <>
          <ActionBar
            name={signatures.length === 0 ? "No signature on a page yet" : `${count(signatures.length, "signature")} on ${signedPages.length === 1 ? `page ${signedPages[0] + 1}` : count(signedPages.length, "page")}`}
            detail={<><span className="max-md:hidden">Your signature is not stored</span><span className="md:hidden">Not stored</span></>}
          >
            <Button kind="bar-quiet" onClick={pdf.close} disabled={saved.saving} className={secondAction}>Use another file</Button>
            <SaveButton saving={saved.saving} progress={saved.progress} disabled={placed.length === 0} onClick={sign}>Save signed PDF</SaveButton>
          </ActionBar>
          <p role="status" className="sr-only">{selected && `${name} selected. Arrow keys move it, Delete removes it.`}</p>
          <LimitDialog />
        </>
      )}
    >
      <OnePagePane
        pdf={pdf} rail onKeyDown={selected && markup.onKeyDown} onPressBeside={clearSelection} thumbnail={thumbnail}
        note={(page) => (itemsOn(page).length ? "signed" : "")}
      >
        {(page, scale) => (
          <PageCanvas
            key={page.id} page={markup.pages[page.index]} number={page.index + 1} pdf={source.pdf} preview={previews[page.id]} scale={scale}
            tool={placing ? "image" : "select"} toolStyle={STYLE} selectedId={markup.selectedOn(page.id)} itemTools={itemTools}
            onSelect={select} onAdd={noShapes} onReplace={markup.replace} onPickImage={place} onAction={actOnSelection}
          />
        )}
      </OnePagePane>
    </WorkArea>
  );
}
