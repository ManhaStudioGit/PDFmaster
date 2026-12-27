"use client";

import { MousePointerClick, PenLine, Plus, Trash2 } from "lucide-react";
import { useCallback, useState } from "react";
import AnnotationLayer from "../components/markup/AnnotationLayer";
import { ItemSettings, QuickSettings } from "../components/markup/ItemSettings";
import PageCanvas, { type SelectionAction, type ToolStyle } from "../components/markup/PageCanvas";
import { clearPictures } from "../components/markup/drawing";
import { useMarkup } from "../components/markup/useMarkup";
import Button from "../components/ui/Button";
import FileNameField from "../components/ui/FileNameField";
import { useUsage } from "../components/UsageProvider";
import DocumentPane from "../components/workspace/DocumentPane";
import FinishedView from "../components/workspace/FinishedView";
import LimitDialog, { FreeFilesNote } from "../components/workspace/LimitDialog";
import PdfUpload from "../components/workspace/PdfUpload";
import { ActionBar, PanelTitle, SaveButton, WorkArea, Workspace, secondAction } from "../components/workspace/Workspace";
import { loadForSaving } from "../lib/browser";
import { count, pdfFileName } from "../lib/pageOrder";
import { dataUrlToBytes } from "../lib/pdf/edit.ts";
import type { Point } from "../lib/pdf/geometry.ts";
import { addSignatures } from "../lib/pdf/stamps.ts";
import { findTool } from "../lib/tools";
import { useOnePdf, type PdfPage } from "../lib/useOnePdf";
import SignatureMaker from "./SignatureMaker";
import type { SignaturePicture } from "./signature";

const TOOL = findTool("/sign-pdf");
const STYLE: ToolStyle = { drawColor: "#000000", textColor: "#000000", fontSize: 16, strokeWidth: 0 };
/** Largest size of a new signature, in points. */
const NEW_SIZE = { width: 180, height: 90 };

export default function SignPage() {
  const markup = useMarkup();
  const { selected, select: selectItem, add, act, clearSelection } = markup;
  const [signatures, setSignatures] = useState<SignaturePicture[]>([]);
  const [chosen, setChosen] = useState(0);
  const [making, setMaking] = useState(false);
  /** On: the next press on a page puts the signature there. */
  const [placing, setPlacing] = useState(false);
  const { enforce, consume } = useUsage();
  const pdf = useOnePdf({
    suffix: "-signed",
    onOpen: (pages, documentId) => markup.load(pages.map(({ index, ...page }) => ({ ...page, source: { kind: "pdf", documentId, index }, annotations: [] }))),
    onClose: () => {
      markup.load([]);
      setSignatures([]);
      setChosen(0);
      setPlacing(false);
      clearPictures();
    },
  });
  const { source, pages, previews, saved, view } = pdf;
  const { focus, setCurrentId } = view;
  const signature = signatures[chosen] as SignaturePicture | undefined;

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
    return <PdfUpload tool={TOOL} pdf={pdf} title="Drop a PDF to sign" description="Draw, type or choose your signature, then place it on the page." />;
  }

  const placed = markup.pages.flatMap((page, pageIndex) => page.annotations.map((item) => ({ item, page, pageIndex })));
  const itemsOn = (page: PdfPage) => markup.pages[page.index].annotations;
  const thumbnail = (page: PdfPage) => itemsOn(page).length > 0
    && <AnnotationLayer page={page} annotations={itemsOn(page)} scale={260 / page.width} />;
  const fileName = pdfFileName(pdf.name, "signed-document");

  if (saved.finished) {
    // Signed pages first, because those are what the person wants to see.
    const shown = [...pages].sort((a, b) => Number(itemsOn(b).length > 0) - Number(itemsOn(a).length > 0));
    return (
      <Workspace tool={TOOL}>
        <FinishedView
          tool={TOOL} {...saved.finished} fileName={fileName} contents={count(pages.length, "page")}
          pages={shown.slice(0, 3).map((page) => ({ preview: previews[page.id], overlay: thumbnail(page) }))}
          onBack={saved.clear} onNewFile={pdf.close}
        >
          <p className="text-muted">Your signature was added as a picture. It is not a certificate-based digital signature.</p>
        </FinishedView>
      </Workspace>
    );
  }

  const current = view.currentPage ?? pages[0];
  const addSignature = (made: SignaturePicture) => {
    setSignatures([...signatures, made]);
    setChosen(signatures.length);
    setPlacing(true);
    clearSelection();
  };
  const startPlacing = (index: number) => {
    setChosen(index);
    setPlacing(true);
    clearSelection();
  };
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

  const placeHere = () => place(current.id, { x: current.width / 2, y: current.height * 0.75 });
  const item = selected && { item: selected, name: "Signature", onChange: markup.changeSelected, onAction: actOnSelection };
  const signatureList = signatures.length > 0 && (
    <ul className="flex flex-wrap gap-2 lg:flex-col">
      {signatures.map((made, index) => (
        <li key={index} className="min-w-0">
          <button
            type="button" aria-pressed={placing && index === chosen} aria-label={`Place signature ${index + 1}`} onClick={() => startPlacing(index)}
            className="grid h-14 w-32 place-items-center rounded-xl border-2 border-line bg-white p-2 hover:border-brand aria-pressed:border-brand lg:h-24 lg:w-full"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- a local picture, not a web image */}
            <img src={made.imageData} alt="" className="max-h-full max-w-full object-contain" />
          </button>
        </li>
      ))}
    </ul>
  );
  const hint = placing ? "Press on the page where it should go." : "Choose a signature to place it again.";

  const settings = item ? (
    <>
      <ItemSettings key={item.item.id} {...item} />
      <Button kind="danger" icon={Trash2} onClick={() => actOnSelection("delete")} className="self-start">Remove signature</Button>
    </>
  ) : (
    <>
      <div className="flex flex-col gap-4">
        <PanelTitle>Your signature</PanelTitle>
        {signatures.length === 0
          ? <p className="text-muted">Draw it, type it, or choose a picture of it.</p>
          : <p className="text-muted">{hint}</p>}
        {signatureList}
        <Button kind={signature ? "secondary" : "primary"} icon={signature ? Plus : PenLine} onClick={() => setMaking(true)}>
          {signature ? "Make another" : "Make your signature"}
        </Button>
        {signature && <Button icon={MousePointerClick} onClick={placeHere}>Place it on page {view.position + 1}</Button>}
      </div>
      <p className="border-t border-line pt-5 text-sm text-muted">
        The signature is added as a picture. It is not a certificate-based digital signature.
      </p>
      <FileNameField value={pdf.name} onChange={pdf.setName} />
      <FreeFilesNote />
      <Button onClick={pdf.close} className="self-start lg:hidden">Use another file</Button>
    </>
  );

  return (
    <WorkArea
      tool={TOOL} history={markup.history} settings={settings} saving={saved.saving}
      quick={item ? <QuickSettings {...item} /> : signature ? (
        <>
          <p className="text-sm text-muted">{hint}</p>
          <div className="flex items-center gap-2 overflow-x-auto">
            {signatureList}
            <Button icon={Plus} onClick={() => setMaking(true)} className="min-h-14">Another</Button>
          </div>
        </>
      ) : <Button kind="primary" icon={PenLine} onClick={() => setMaking(true)} className="min-h-12">Make your signature</Button>}
      actions={(
        <>
          <ActionBar name={source.file.name} detail={placed.length ? `${count(placed.length, "signature")} placed` : "Place a signature first"}>
            <Button kind="bar-quiet" onClick={pdf.close} disabled={saved.saving} className={secondAction}>Use another file</Button>
            <SaveButton icon={PenLine} saving={saved.saving} progress={saved.progress} disabled={placed.length === 0} onClick={sign}>Save signed PDF</SaveButton>
          </ActionBar>
          <p role="status" className="sr-only">{selected && "Signature selected. Arrow keys move it, Delete removes it."}</p>
          <SignatureMaker open={making} onClose={() => setMaking(false)} onMake={addSignature} />
          <LimitDialog />
        </>
      )}
    >
      <DocumentPane
        pdf={pdf} history={markup.history} onKeyDown={markup.onKeyDown} onPressBeside={clearSelection} thumbnail={thumbnail}
        note={(page) => (itemsOn(page).length ? "signed" : "")}
        renderPage={(page, scale) => (
          <PageCanvas
            page={markup.pages[page.index]} number={page.index + 1} pdf={source.pdf} preview={previews[page.id]} scale={scale}
            tool={placing ? "image" : "select"} toolStyle={STYLE} selectedId={markup.selectedOn(page.id)}
            onSelect={select} onAdd={noShapes} onReplace={markup.replace} onPickImage={place} onAction={actOnSelection}
          />
        )}
      />
    </WorkArea>
  );
}
