"use client";

import { Minimize2 } from "lucide-react";
import { useState } from "react";
import Button from "../components/ui/Button";
import { Choices } from "../components/ui/Controls";
import FileNameField from "../components/ui/FileNameField";
import DocumentPane from "../components/workspace/DocumentPane";
import FinishedView from "../components/workspace/FinishedView";
import PdfUpload from "../components/workspace/PdfUpload";
import { ActionBar, PanelTitle, SaveButton, WorkArea, Workspace, secondAction } from "../components/workspace/Workspace";
import { compressPdf } from "../lib/pagePictures";
import { count, formatSize, pdfFileName } from "../lib/pageOrder";
import { findTool } from "../lib/tools";
import { useOnePdf } from "../lib/useOnePdf";
import CompressedPage from "./CompressedPage";

const TOOL = findTool("/compress");

/** `scale` is pixels for each point, `quality` is how much of the JPEG detail is kept. */
const LEVELS = {
  recommended: { scale: 1.5, quality: 0.8 },
  standard: { scale: 1, quality: 0.6 },
  max: { scale: 0.7, quality: 0.4 },
};
type Level = keyof typeof LEVELS;
const LEVEL_CHOICES: { value: Level; label: string; hint: string }[] = [
  { value: "recommended", label: "Recommended", hint: "Sharpest pages." },
  { value: "standard", label: "Standard", hint: "Smaller file, softer pages." },
  { value: "max", label: "Smallest", hint: "Small text may be hard to read." },
];

export default function CompressPage() {
  const [level, setLevel] = useState<Level>("recommended");
  const pdf = useOnePdf({ suffix: "-compressed", forEditing: false });
  const { source, pages, previews, saved, setErrors } = pdf;

  if (!source) {
    return (
      <PdfUpload
        tool={TOOL} pdf={pdf} title="Drop a PDF to make smaller"
        description="Turns each page into a smaller picture. Works best for scans and photos."
      />
    );
  }

  const before = source.file.size;
  const fileName = pdfFileName(pdf.name, "compressed-document");

  if (saved.finished) {
    const after = saved.finished.blob.size;
    const reduction = Math.round((1 - after / before) * 100);
    return (
      <Workspace tool={TOOL}>
        <FinishedView
          tool={TOOL} {...saved.finished} fileName={fileName} contents={count(pages.length, "page")}
          pages={pages.slice(0, 3).map((page) => ({ preview: previews[page.id] }))} onBack={saved.clear} onNewFile={pdf.close}
        >
          <dl className="flex gap-8 rounded-xl border border-line bg-surface px-5 py-4">
            {[["Before", formatSize(before)], ["Now", formatSize(after)], ["Saved", reduction < 1 ? "Under 1%" : reduction > 99 ? "Over 99%" : `${reduction}%`]].map(([label, value]) => (
              <div key={label}>
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="font-heading text-xl font-bold tracking-tight">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="rounded-xl bg-warning-tint px-4 py-3.5 text-sm text-warning">
            Pages are now pictures, so their text can&apos;t be selected or searched. Keep your original too.
          </p>
        </FinishedView>
      </Workspace>
    );
  }

  const choose = (next: Level) => {
    setLevel(next);
    setErrors([]);
  };
  const compress = () => saved.save(async (report) => {
    const bytes = await compressPdf(source.file, LEVELS[level], report);
    if (bytes.length < before) return bytes;
    // A larger file is never offered as the result.
    setErrors([
      `This setting would make the file larger (${formatSize(before)} to ${formatSize(bytes.length)}), so nothing was changed. `
      + (level === "max" ? "Your original is already the best version." : "Try a stronger setting, or keep your original."),
    ]);
    return null;
  });

  const settings = (
    <>
      <PanelTitle>How small</PanelTitle>
      <Choices label="Level" hideLabel options={LEVEL_CHOICES} value={level} onChange={choose} />
      <p className="text-sm text-muted">The pages show how sharp the new file will be.</p>
      <p className="rounded-xl bg-warning-tint px-4 py-3.5 text-sm text-warning">
        Text in the new file can&apos;t be selected or searched, and links stop working. Your original does not change.
      </p>
      <FileNameField value={pdf.name} onChange={pdf.setName} />
      <Button onClick={pdf.close} className="self-start lg:hidden">Use another file</Button>
    </>
  );

  return (
    <WorkArea
      tool={TOOL} settings={settings} saving={saved.saving}
      quick={(
        <>
          <Choices label="Level" hideLabel columns={3} options={LEVEL_CHOICES.map(({ value, label }) => ({ value, label }))} value={level} onChange={choose} />
          <p className="text-sm text-muted">Pages become pictures, so their text can&apos;t be selected afterwards.</p>
        </>
      )}
      actions={(
        <ActionBar name={source.file.name} detail={`${count(pages.length, "page")}, ${formatSize(before)}`}>
          <Button kind="bar-quiet" onClick={pdf.close} disabled={saved.saving} className={secondAction}>Use another file</Button>
          <SaveButton icon={Minimize2} saving={saved.saving} progress={saved.progress} onClick={compress}>Compress PDF</SaveButton>
        </ActionBar>
      )}
    >
      <DocumentPane
        pdf={pdf}
        renderPage={(page, scale) => <CompressedPage page={page} shownAt={scale} pdf={source.pdf} preview={previews[page.id]} {...LEVELS[level]} />}
      />
    </WorkArea>
  );
}
