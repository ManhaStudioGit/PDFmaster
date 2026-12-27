"use client";

import { ArrowDown, FileCheck, FileX, Info } from "lucide-react";
import { useRef, useState } from "react";
import Button from "../components/ui/Button";
import FileNameField from "../components/ui/FileNameField";
import FileCard from "../components/workspace/FileCard";
import FinishedView from "../components/workspace/FinishedView";
import ToolStart from "../components/workspace/ToolStart";
import { ActionBar, Fact, PanelTitle, SaveButton, Tip, Warning, WorkArea, secondAction } from "../components/workspace/Workspace";
import { useHandedFiles } from "../lib/handedFiles";
import { count, formatSize, pageRanges, pdfFileName, withoutExtension } from "../lib/pageOrder";
import { describeError } from "../lib/pdfErrors";
import { repairPdf, type Repaired } from "../lib/repairPdf";
import { findTool } from "../lib/tools";
import { useSavedFile } from "../lib/useSavedFile";

const TOOL = findTool("/repair-pdf");
const STEPS = [
  { title: "Choose the broken file", text: "Pick it, or drop it on the page." },
  { title: "See what was found", text: "The tool looks for every page it can still read." },
  { title: "Save", text: "You get a clean PDF. Your original does not change." },
];
const QUESTIONS = [
  { title: "Is my file uploaded?", text: "No. The tool runs in your browser, so the file stays on your device." },
  { title: "Can every file be repaired?", text: "No. Parts that are missing from the file can't come back, for example after a download that stopped early." },
  { title: "What if it doesn't work?", text: "Try to get the file again from where it came from. A new download or a new copy often helps." },
];
const NOTHING_FOUND = "No page could be read in this file, so it can't be repaired. Try to get another copy.";

export default function RepairPage() {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<Repaired | null>(null);
  const [working, setWorking] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [name, setName] = useState("");
  const saved = useSavedFile(setErrors);
  // Goes up when the person starts over, so work that is still running is dropped.
  const session = useRef(0);

  const close = () => {
    session.current++;
    setFile(null);
    setResult(null);
    setWorking(null);
    setErrors([]);
    saved.clear();
  };

  const open = async (files: File[], rejected: File[] = []) => {
    close();
    const chosen = files[0];
    if (!chosen) {
      if (rejected[0]) setErrors([`${rejected[0].name} was not added because it isn't a PDF.`]);
      return;
    }
    const mine = session.current;
    setWorking(chosen.name);
    try {
      const repaired = await repairPdf(chosen, () => {});
      if (mine !== session.current) return;
      setFile(chosen);
      setResult(repaired);
      setName(`${withoutExtension(chosen.name)}-repaired`);
    } catch (error) {
      const reason = describeError(error, NOTHING_FOUND);
      if (mine === session.current) setErrors([reason]);
    } finally {
      if (mine === session.current) setWorking(null);
    }
  };
  useHandedFiles((files) => void open(files));

  if (!file || !result) {
    return (
      <ToolStart
        tool={TOOL} intro="Try to open a PDF that other programs refuse." steps={STEPS} questions={QUESTIONS}
        next={["/compress", "/merge", "/organize-pdf", "/pdf-to-jpg"]}
        upload={{ title: "Drop the broken PDF here", description: "Choose one file. The tool starts to look for its pages.", opening: working, errors, onFiles: open, onCancel: close }}
      />
    );
  }

  const fileName = pdfFileName(name, "repaired-document");
  const { bytes, pageCount, way, unreadable } = result;
  const problems = (
    <>
      {unreadable.length > 0 && (
        <Warning><strong className="font-semibold">Check {unreadable.length === 1 ? "page" : "pages"} {pageRanges(unreadable)}.</strong> Something is missing there.</Warning>
      )}
      {way === "pictures" && <Warning>The pages are pictures now, because the file was too damaged to keep its text.</Warning>}
    </>
  );
  if (saved.finished) {
    return (
      <FinishedView tool={TOOL} {...saved.finished} fileName={fileName} contents={count(pageCount, "page")} pages={[]} backLabel="Back" onBack={saved.clear} onNewFile={close}>
        {problems}
      </FinishedView>
    );
  }

  return (
    <WorkArea
      tool={TOOL} settingsBelow saving={saved.saving}
      settings={(
        <>
          <div>
            <PanelTitle>What was found</PanelTitle>
            <dl className="mt-1.5">
              <Fact label="Pages">{pageCount}</Fact>
              <Fact label="With problems">{unreadable.length === 0 ? "None" : pageRanges(unreadable)}</Fact>
              <Fact label="Text">{way === "rebuilt" ? "Kept" : "Now pictures"}</Fact>
              <Fact label="New size">{formatSize(bytes.length)}</Fact>
            </dl>
          </div>
          {problems}
          <FileNameField value={name} onChange={setName} />
          <Tip icon={Info}>Compare the new file with what you remember. Parts that were never in the file can&apos;t be found.</Tip>
          <Button onClick={close} className="self-start md:hidden">Use another file</Button>
        </>
      )}
      actions={(
        <ActionBar name={`${count(pageCount, "page")} found`} detail={<span className="max-md:hidden">Your original file does not change</span>}>
          <Button kind="bar-quiet" onClick={close} className={secondAction}>Use another file</Button>
          <SaveButton saving={saved.saving} progress={null} onClick={() => saved.save(async () => bytes)}>Save PDF</SaveButton>
        </ActionBar>
      )}
    >
      <section aria-label="File" className="flex min-w-0 flex-1 flex-col items-center overflow-y-auto bg-canvas p-4 max-md:flex-none max-md:overflow-visible md:p-8">
        <div className="flex w-full max-w-lg flex-col items-center gap-3 md:my-auto">
          <FileCard icon={FileX} name={file.name} detail={`${formatSize(file.size)}, your file now`} />
          <ArrowDown aria-hidden className="size-7 flex-none text-accent" />
          <FileCard icon={FileCheck} name={fileName} detail={`${count(pageCount, "page")}, written new`} strong />
        </div>
      </section>
    </WorkArea>
  );
}
