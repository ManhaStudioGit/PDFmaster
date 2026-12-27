"use client";

import { Info, LoaderCircle, TextSelect } from "lucide-react";
import { useState } from "react";
import Button from "../components/ui/Button";
import { Choices, Switch } from "../components/ui/Controls";
import FileNameField from "../components/ui/FileNameField";
import FinishedView from "../components/workspace/FinishedView";
import OnePagePane from "../components/workspace/OnePagePane";
import PageView from "../components/workspace/PageView";
import PdfStart from "../components/workspace/PdfStart";
import { ActionBar, PanelTitle, SaveButton, Tip, Warning, WorkArea, secondAction } from "../components/workspace/Workspace";
import { count, formatSize, pdfFileName } from "../lib/pageOrder";
import { findTool } from "../lib/tools";
import { useOnePdf } from "../lib/useOnePdf";
import BeforeAfter from "./BeforeAfter";
import { useOpenBytes, useSmallFiles, type Level } from "./useSmallFiles";

const TOOL = findTool("/compress");
const STEPS = [
  { title: "Choose a file", text: "Pick it, or drop it on the page." },
  { title: "Choose how small", text: "See the real size of each choice, and compare the pages." },
  { title: "Save", text: "You get a new PDF. Your original does not change." },
];
const QUESTIONS = [
  { title: "Is my file uploaded?", text: "No. The tool runs in your browser, so the file stays on your device." },
  { title: "Can I still select the text?", text: "Yes. Only the pictures get lighter. Text and links stay as they are, unless you choose to turn pages into pictures." },
  { title: "Which files get smaller?", text: "Files with photos and scans. A file with only text is usually small already." },
];
const LEVEL_CHOICES: { value: Level; label: string; hint: string }[] = [
  { value: "best", label: "Best quality", hint: "For printing" },
  { value: "balanced", label: "Balanced", hint: "For screens and email" },
  { value: "smallest", label: "Smallest", hint: "Pictures get softer" },
];

/** Below this share of the old size it is worth saving. */
const WORTH_IT = 0.99;

const lessThan = (after: number, before: number) => {
  const percent = Math.round((1 - after / before) * 100);
  return `${Math.min(Math.max(percent, 1), 99)}%`;
};

export default function CompressPage() {
  const [level, setLevel] = useState<Level>("balanced");
  const [gray, setGray] = useState(false);
  const [flat, setFlat] = useState(false);
  const pdf = useOnePdf({ suffix: "-compressed", forEditing: false, wholePages: true, onClose: () => { setGray(false); setFlat(false); } });
  const { source, pages, previews, saved } = pdf;
  const { fileAt, progress } = useSmallFiles(source?.file, level, { gray, flat });
  const result = fileAt(level);
  const smallPdf = useOpenBytes(result?.bytes);

  if (!source) {
    return (
      <PdfStart
        tool={TOOL} pdf={pdf} intro="Make a file small enough to send." description="Choose one file. You see the new size before you save."
        steps={STEPS} questions={QUESTIONS} next={["/merge", "/split", "/protect-pdf", "/pdf-to-jpg"]}
      />
    );
  }

  const before = source.file.size;
  const after = result?.bytes?.length ?? before;
  const helps = after < before * WORTH_IT;
  const fileName = pdfFileName(pdf.name, "compressed-document");

  if (saved.finished) {
    return (
      <FinishedView
        tool={TOOL} {...saved.finished} fileName={fileName} contents={count(pages.length, "page")}
        pages={pages.slice(0, 3).map((page) => ({ preview: previews[page.id] }))} onBack={saved.clear} onNewFile={pdf.close}
      >
        <dl className="flex gap-8 rounded-xl border border-line bg-surface px-5 py-4">
          {[["Before", formatSize(before)], ["Now", formatSize(after)], ["Smaller by", lessThan(after, before)]].map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="font-heading text-xl font-bold tracking-tight">{value}</dd>
            </div>
          ))}
        </dl>
        {flat && <Warning>Pages are now pictures, so their text can&apos;t be selected or searched. Keep your original too.</Warning>}
      </FinishedView>
    );
  }

  const sizeOf = (which: Level) => {
    const file = fileAt(which);
    if (!file) return <><LoaderCircle aria-hidden className="size-[18px] animate-spin text-muted" /><span className="sr-only">Measuring</span></>;
    if (!file.bytes) return "Not possible";
    return file.bytes.length < before * WORTH_IT ? formatSize(file.bytes.length) : <span className="font-normal text-muted">No gain</span>;
  };

  const settings = (
    <>
      <div>
        <PanelTitle>How small?</PanelTitle>
        <div className="mt-3.5">
          <Choices label="How small" hideLabel options={LEVEL_CHOICES.map((choice) => ({ ...choice, note: sizeOf(choice.value) }))} value={level} onChange={setLevel} />
        </div>
      </div>
      {result && !helps && (
        <Warning>
          {result.bytes ? <strong className="font-semibold">This would not be smaller than your file. </strong> : <strong className="font-semibold">This file can&apos;t be made smaller this way. </strong>}
          {!flat ? "Try turning the pages into pictures, below." : level === "smallest" ? "Your original is already the best version." : "Try a smaller choice, or keep your original."}
        </Warning>
      )}
      <div className="flex flex-col gap-3">
        <Switch label="Turn color into gray" hint={flat ? "The whole page" : "Only in pictures"} checked={gray} onChange={setGray} />
        <Switch label="Turn pages into pictures" hint="Can help when nothing else does" checked={flat} onChange={setFlat} />
      </div>
      <div className="flex flex-col gap-2.5">
        {flat
          ? <Warning>Text in the new file can&apos;t be selected or searched, and links stop working.</Warning>
          : <Tip icon={TextSelect}>Text stays text. You can still search and copy it.</Tip>}
        {result && result.leftAlone > 0 && <Tip icon={Info}>{count(result.leftAlone, "picture")} of a rare kind {result.leftAlone === 1 ? "stays as it is" : "stay as they are"}.</Tip>}
        <Tip icon={Info}>Sizes are measured on your file, not guessed.</Tip>
      </div>
      <div>
        <PanelTitle>Your new PDF</PanelTitle>
        <div className="mt-3"><FileNameField value={pdf.name} onChange={pdf.setName} /></div>
      </div>
      <Button onClick={pdf.close} className="self-start md:hidden">Use another file</Button>
    </>
  );

  return (
    <WorkArea
      tool={TOOL} settings={settings} settingsBelow saving={saved.saving}
      actions={(
        <ActionBar
          name={!result ? "Measuring your file" : helps ? `${formatSize(after)}, ${lessThan(after, before)} smaller` : "Not smaller"}
          detail={!result && progress ? `${progress.done} of ${progress.total}` : <><span className="max-md:hidden">{count(pages.length, "page")}, was </span><span className="md:hidden">Was </span>{formatSize(before)}</>}
        >
          <Button kind="bar-quiet" onClick={pdf.close} disabled={saved.saving} className={secondAction}>Use another file</Button>
          <SaveButton saving={saved.saving} progress={null} disabled={!helps} onClick={() => saved.save(async () => result!.bytes)}>Save small PDF</SaveButton>
        </ActionBar>
      )}
    >
      <OnePagePane pdf={pdf}>
        {(page, scale) => {
          const shown = { pageNumber: page.index + 1, preview: previews[page.id], size: page, scale };
          return (
            <BeforeAfter
              beforeLabel={`Before, ${formatSize(before)}`} afterLabel={result?.bytes ? `After, ${formatSize(after)}` : "After"}
              before={<PageView key={page.id} pdf={source.pdf} label={`Page ${page.index + 1}, before`} {...shown} />}
              after={<PageView key={page.id} pdf={smallPdf ?? source.pdf} label={`Page ${page.index + 1}, after`} {...shown} />}
            />
          );
        }}
      </OnePagePane>
    </WorkArea>
  );
}
