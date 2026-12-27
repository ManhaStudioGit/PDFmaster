"use client";

import { Droplets } from "lucide-react";
import { useState } from "react";
import Button from "../components/ui/Button";
import { Slider, TextField } from "../components/ui/Controls";
import FileNameField from "../components/ui/FileNameField";
import DocumentPane, { DocumentPage } from "../components/workspace/DocumentPane";
import FinishedView from "../components/workspace/FinishedView";
import PdfUpload from "../components/workspace/PdfUpload";
import Stamp from "../components/workspace/Stamp";
import { ActionBar, PanelTitle, SaveButton, WorkArea, Workspace, secondAction } from "../components/workspace/Workspace";
import { loadForSaving, rasterizeText } from "../lib/browser";
import { count, pdfFileName } from "../lib/pageOrder";
import type { Point } from "../lib/pdf/geometry.ts";
import { addWatermark } from "../lib/pdf/stamps.ts";
import { findTool } from "../lib/tools";
import { useOnePdf, type PdfPage } from "../lib/useOnePdf";
import { useStampPosition } from "../lib/useStampPosition";

const TOOL = findTool("/watermark");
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
    return <PdfUpload tool={TOOL} pdf={pdf} title="Drop a PDF to watermark" description="Put the same words across every page." />;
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
      <Workspace tool={TOOL}>
        <FinishedView
          tool={TOOL} {...saved.finished} fileName={fileName} contents={count(pages.length, "page")}
          pages={pages.slice(0, 3).map((page) => ({ preview: previews[page.id], overlay: small(page, 240) }))}
          onBack={saved.clear} onNewFile={pdf.close}
        />
      </Workspace>
    );
  }

  const settings = (
    <>
      <PanelTitle>Watermark</PanelTitle>
      <TextField label="Words" value={text} onChange={setText} />
      <Slider label="Size" min={20} max={150} value={size} onChange={setSize} />
      <Slider label="Strength" suffix="%" min={10} max={100} value={strength} onChange={setStrength} />
      <Slider label="Angle" suffix="°" min={-90} max={90} value={angle} onChange={setAngle} />
      <div>
        <Button onClick={() => setCenter(MIDDLE)} disabled={center.x === 0.5 && center.y === 0.5}>Move to the middle</Button>
        <p className="mt-2 text-sm text-muted">Drag the words to move them. Every page follows.</p>
      </div>
      <FileNameField value={pdf.name} onChange={pdf.setName} />
      <Button onClick={pdf.close} className="self-start lg:hidden">Use another file</Button>
    </>
  );

  return (
    <WorkArea
      tool={TOOL} settings={settings} saving={saved.saving} quick={<TextField label="Words" hideLabel value={text} onChange={setText} />}
      actions={(
        <ActionBar name={source.file.name} detail={empty ? "Type the words first" : `On ${count(pages.length, "page")}`}>
          <Button kind="bar-quiet" onClick={pdf.close} disabled={saved.saving} className={secondAction}>Use another file</Button>
          <SaveButton
            icon={Droplets} saving={saved.saving} progress={saved.progress} disabled={empty}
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
