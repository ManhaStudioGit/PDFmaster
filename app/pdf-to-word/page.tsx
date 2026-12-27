"use client";

import { ArrowRight, FileText, FileType2, Info } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Button from "../components/ui/Button";
import { Choices, Switch } from "../components/ui/Controls";
import FileNameField from "../components/ui/FileNameField";
import PageNumbersField from "../components/ui/PageNumbersField";
import { useUsage } from "../components/UsageProvider";
import { DocumentPage } from "../components/workspace/DocumentPane";
import FinishedView from "../components/workspace/FinishedView";
import LimitDialog, { FreeFilesNote } from "../components/workspace/LimitDialog";
import OnePagePane from "../components/workspace/OnePagePane";
import PdfStart from "../components/workspace/PdfStart";
import { ActionBar, PanelTitle, SaveButton, Tip, Warning, WorkArea, secondAction } from "../components/workspace/Workspace";
import { count, pageRanges, safeFileName } from "../lib/pageOrder";
import { findTool } from "../lib/tools";
import { useOnePdf } from "../lib/useOnePdf";
import { makeWordFile, wordReader, type Block, type WordChoices } from "../lib/wordFile";
import WordPreview from "./WordPreview";

const TOOL = findTool("/pdf-to-word");
const STEPS = [
  { title: "Choose a file", text: "Pick it, or drop it on the page." },
  { title: "Check the preview", text: "See each page next to what it becomes, and choose what to move." },
  { title: "Save", text: "You get a Word file. Your PDF does not change." },
];
const QUESTIONS = [
  { title: "Is my file uploaded?", text: "No. The tool runs in your browser, so the file stays on your device." },
  { title: "Will it look the same?", text: "Not exactly. Text, headings, lists and pictures move over. Fonts, columns and tables do not." },
  { title: "What about scans?", text: "A scan is a picture of text, and this tool can't read text from pictures." },
];
const NO_TEXT = "No text was found. This PDF looks like a scan, and this tool can't read text from pictures.";

export default function PdfToWordPage() {
  const [choices, setChoices] = useState<WordChoices>({ structure: true, pictures: true, pageNumbers: false });
  /** Page numbers to move. */
  const [wanted, setWanted] = useState<number[]>([]);
  const [emptyPages, setEmptyPages] = useState<number[]>([]);
  const [shown, setShown] = useState<{ key: string; blocks: Block[] } | null>(null);
  const [side, setSide] = useState<"pdf" | "word">("word");
  const { enforce, consume } = useUsage();
  const pdf = useOnePdf({
    suffix: "", forEditing: false, wholePages: true, sideBySide: true,
    onOpen: (pages) => { setWanted(pages.map((page) => page.index + 1)); setEmptyPages([]); setShown(null); },
  });
  const { source, pages, previews, saved, view } = pdf;
  const reader = useMemo(() => source && wordReader(source.pdf), [source]);
  const number = (view.currentPage?.index ?? 0) + 1;
  const key = `${source?.id} ${number} ${JSON.stringify(choices)}`;

  useEffect(() => {
    let cancelled = false;
    reader?.emptyPages().then((empty) => { if (!cancelled) setEmptyPages(empty); }).catch((error) => console.error(error));
    return () => { cancelled = true; };
  }, [reader]);

  useEffect(() => {
    let cancelled = false;
    reader?.blocksOf(number, choices).then((blocks) => { if (!cancelled) setShown({ key, blocks }); }).catch((error) => console.error(error));
    return () => { cancelled = true; };
  }, [reader, number, choices, key]);

  if (!source || !reader) {
    return (
      <PdfStart
        tool={TOOL} pdf={pdf} intro="Move the text and pictures into a file you can edit." description="Choose one file. You see a preview of the Word file next."
        steps={STEPS} questions={QUESTIONS} next={["/edit-pdf", "/compress", "/split", "/pdf-to-jpg"]}
      />
    );
  }

  const fileName = safeFileName(pdf.name, "document", ".docx");
  const chosen = pages.filter((page) => wanted.includes(page.index + 1));
  const withoutText = emptyPages.filter((page) => wanted.includes(page));
  const nothingToRead = chosen.length > 0 && withoutText.length === chosen.length;
  const emptyNote = withoutText.length > 0 && !nothingToRead && (
    <Warning>
      <strong className="font-semibold">Check {withoutText.length === 1 ? "page" : "pages"} {pageRanges(withoutText)}.</strong>{" "}
      No text was found there. {withoutText.length === 1 ? "It may be a scan" : "They may be scans"}.
    </Warning>
  );

  if (saved.finished) {
    return (
      <FinishedView
        tool={TOOL} {...saved.finished} kind="Word file" fileName={fileName} contents={count(chosen.length, "page")}
        pages={chosen.slice(0, 3).map((page) => ({ preview: previews[page.id] }))} onBack={saved.clear} onNewFile={pdf.close}
      >
        {emptyNote}
        <p className="text-muted">Fonts, columns and tables can look different in Word, so check the file before you send it.</p>
      </FinishedView>
    );
  }

  const convert = () => {
    if (!enforce(1)) return;
    void saved.save(async (report) => {
      const file = await makeWordFile(reader, chosen.map((page) => page.index + 1), choices, report);
      consume(1);
      return file;
    });
  };
  const change = (updates: Partial<WordChoices>) => setChoices({ ...choices, ...updates });

  const settings = (
    <>
      <div>
        <PanelTitle>What to move</PanelTitle>
        <div className="mt-2 flex flex-col gap-1.5">
          <Switch label="Headings and lists" checked={choices.structure} onChange={(structure) => change({ structure })} />
          <Switch label="Pictures" checked={choices.pictures} onChange={(pictures) => change({ pictures })} />
          <Switch label="Page numbers" checked={choices.pageNumbers} onChange={(pageNumbers) => change({ pageNumbers })} />
        </div>
      </div>
      <PageNumbersField label="Pages" value={wanted} last={pages.length} onChange={setWanted} />
      {nothingToRead ? <Warning>{NO_TEXT}</Warning> : emptyNote}
      <Tip icon={Info}>Fonts, columns and tables are not kept. The preview shows what will be in the file.</Tip>
      <div className="flex flex-col gap-2.5">
        <FileNameField value={pdf.name} onChange={pdf.setName} extension=".docx" />
        <FreeFilesNote />
      </div>
      <Button onClick={pdf.close} className="self-start md:hidden">Use another file</Button>
    </>
  );
  const caption = (Icon: typeof FileText, name: string, detail: string) => (
    <figcaption className="flex h-10 items-center gap-2 font-semibold">
      <Icon aria-hidden className="size-[18px] text-accent" />{name}<span className="text-sm font-normal text-muted">{detail}</span>
    </figcaption>
  );

  return (
    <WorkArea
      tool={TOOL} settings={settings} settingsBelow saving={saved.saving}
      actions={(
        <>
          <ActionBar
            name={`${count(chosen.length, "page")} to Word`}
            detail={chosen.length === 0 ? "Choose at least one page" : <><span className="max-md:hidden">You can edit the text in Word</span><span className="md:hidden">.docx</span></>}
          >
            <Button kind="bar-quiet" onClick={pdf.close} disabled={saved.saving} className={secondAction}>Use another file</Button>
            <SaveButton saving={saved.saving} progress={saved.progress} disabled={chosen.length === 0 || nothingToRead} onClick={convert}>Save Word file</SaveButton>
          </ActionBar>
          <LimitDialog />
        </>
      )}
    >
      <OnePagePane
        pdf={pdf}
        bar={!view.hasPair && (
          <div className="flex-none px-4 pt-4">
            <Choices label="Show" hideLabel columns={2} value={side} onChange={setSide} options={[{ value: "pdf", label: "Your PDF" }, { value: "word", label: "Word file" }]} />
          </div>
        )}
      >
        {(page, scale) => (
          <div className="flex items-center">
            {(view.hasPair || side === "pdf") && (
              <figure>
                {caption(FileText, "Your PDF", `page ${page.index + 1} of ${pages.length}`)}
                <DocumentPage key={page.id} page={page} scale={scale} pdf={source.pdf} preview={previews[page.id]} />
              </figure>
            )}
            {view.hasPair && <span aria-hidden className="grid w-[72px] flex-none place-items-center text-accent"><ArrowRight className="size-7" /></span>}
            {(view.hasPair || side === "word") && (
              <figure>
                {caption(FileType2, "Word file", wanted.includes(page.index + 1) ? "preview" : "this page is left out")}
                <WordPreview key={page.id} blocks={shown?.key === key ? shown.blocks : undefined} width={page.width} height={page.height} scale={scale} />
              </figure>
            )}
          </div>
        )}
      </OnePagePane>
    </WorkArea>
  );
}
