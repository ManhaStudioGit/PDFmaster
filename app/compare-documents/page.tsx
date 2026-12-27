"use client";

import { ArrowLeftRight, ChevronDown, ChevronUp, Info } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import Button, { IconButton } from "../components/ui/Button";
import { Switch } from "../components/ui/Controls";
import FinishedView from "../components/workspace/FinishedView";
import ToolStart from "../components/workspace/ToolStart";
import { ActionBar, CanvasBar, Fact, PanelTitle, SaveButton, Tip, WorkArea, secondAction } from "../components/workspace/Workspace";
import { changeReport } from "../lib/changeReport.ts";
import { diffWords } from "../lib/diff.ts";
import { linesOf } from "../lib/docs/blocks.ts";
import { readDocument } from "../lib/docs/readDocument";
import { FILE_KINDS } from "../lib/fileKinds";
import { useHandedFiles } from "../lib/handedFiles";
import { markedLines, type MarkedPart } from "../lib/markedLines.ts";
import { count, withoutEnding } from "../lib/pageOrder";
import { describeError } from "../lib/pdfErrors";
import { findTool } from "../lib/tools";
import { useSavedFile } from "../lib/useSavedFile";
import { useTwoFiles } from "../lib/useTwoFiles";

const TOOL = findTool("/compare-documents");
const STEPS = [
  { title: "Choose two files", text: "The older and the newer version. They can be of different kinds." },
  { title: "Read the changes", text: "Removed words are red and crossed out. New words are green." },
  { title: "Save a list", text: "Keep a list of the changes, if you need one." },
];
const QUESTIONS = [
  { title: "Are my files uploaded?", text: "No. The tool runs in your browser, so both files stay on your device." },
  { title: "What is compared?", text: "Only the words. Fonts, colors, pictures and spacing don't count as a change." },
  { title: "Can I compare Word with PDF?", text: "Yes. PDF, Word, text, Markdown and HTML files work in any mix. For the look of two PDFs, use Compare PDF." },
];
const FAILED = "couldn't be read. It may be damaged, or locked with a password.";

type Pair = { older: File; newer: File; lines: [string[][], string[][]] };

export default function CompareDocumentsPage() {
  const [pair, setPair] = useState<Pair | null>(null);
  const [opening, setOpening] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [onlyChanges, setOnlyChanges] = useState(false);
  const [current, setCurrent] = useState(-1);
  const text = useRef<HTMLDivElement>(null);
  const saved = useSavedFile(setErrors);
  const session = useRef(0);

  const open = async (older: File, newer: File) => {
    const mine = ++session.current;
    setPair(null);
    setErrors([]);
    setCurrent(-1);
    const lines: string[][][] = [];
    for (const file of [older, newer]) {
      setOpening(file.name);
      try {
        lines.push(linesOf(await readDocument(file)).map((line) => line.split(/\s+/).filter(Boolean)));
      } catch (error) {
        const reason = describeError(error, `${file.name} ${FAILED}`);
        if (mine === session.current) setErrors([reason]);
      }
      if (mine !== session.current) return;
    }
    setOpening(null);
    if (lines.length === 2) setPair({ older, newer, lines: [lines[0], lines[1]] });
  };
  const two = useTwoFiles((older, newer) => void open(older, newer));
  const close = () => {
    session.current++;
    setPair(null);
    setOpening(null);
    setErrors([]);
    two.reset();
    saved.clear();
  };
  useHandedFiles((files) => two.add(files));

  const { changes, marked } = useMemo(() => {
    if (!pair) return { changes: [], marked: [] };
    const found = diffWords(...pair.lines);
    return { changes: found, marked: markedLines(...pair.lines, found) };
  }, [pair]);

  if (!pair) {
    return (
      <ToolStart
        tool={TOOL} intro="See which words changed between two versions." steps={STEPS} questions={QUESTIONS}
        next={["/compare-pdf", "/convert-documents", "/extract-text", "/word-to-pdf"]}
        upload={{ ...two.words, multiple: true, accept: FILE_KINDS.documents, opening, errors: [...two.problems, ...errors], onFiles: two.add, onCancel: close }}
      />
    );
  }

  const { older, newer, lines } = pair;
  const [before, after] = lines.map((list) => list.flat());
  const summary = changes.length ? count(changes.length, "change") : "No changed words";
  if (saved.finished) {
    return (
      <FinishedView
        tool={TOOL} {...saved.finished} kind="list" fileName={`${withoutEnding(newer.name)}-changes.html`} contents={summary} pages={[]}
        backLabel="Back to the text" onBack={saved.clear} onNewFile={close}
      >
        <p className="text-muted">Open the list in your browser. You can print it or send it on.</p>
      </FinishedView>
    );
  }

  const go = (step: number) => {
    const next = (Math.max(current, step > 0 ? -1 : 0) + step + changes.length) % changes.length;
    setCurrent(next);
    text.current?.querySelector(`[data-change="${next}"]`)?.scrollIntoView({ block: "center" });
  };
  const removed = changes.reduce((sum, change) => sum + change.removed[1] - change.removed[0], 0);
  const added = changes.reduce((sum, change) => sum + change.added[1] - change.added[0], 0);
  const draw = (part: MarkedPart, index: number) => {
    if (part.kind === "same") return `${part.text} `;
    const ring = part.change === current ? "ring-2 ring-ink" : "";
    return part.kind === "removed"
      ? <span key={index}><del data-change={part.change} className={`rounded bg-danger-tint px-0.5 text-danger ${ring}`}>{part.text}</del> </span>
      : <span key={index}><ins data-change={part.change} className={`rounded bg-success-tint px-0.5 font-semibold text-success no-underline ${ring}`}>{part.text}</ins> </span>;
  };
  const shown = onlyChanges ? marked.filter((line) => line.some((part) => part.kind !== "same")) : marked;

  return (
    <WorkArea
      tool={TOOL} saving={saved.saving}
      settings={(
        <>
          <div>
            <PanelTitle>{summary}</PanelTitle>
            <dl className="mt-1.5">
              <Fact label="Words removed">{removed.toLocaleString("en-US")}</Fact>
              <Fact label="Words added">{added.toLocaleString("en-US")}</Fact>
            </dl>
          </div>
          <Switch label="Only paragraphs with changes" checked={onlyChanges} onChange={setOnlyChanges} />
          <dl>
            <dt className="text-sm text-muted">Older version</dt><dd className="font-semibold [overflow-wrap:anywhere]">{older.name}</dd>
            <dt className="mt-3 text-sm text-muted">Newer version</dt><dd className="font-semibold [overflow-wrap:anywhere]">{newer.name}</dd>
          </dl>
          <Button icon={ArrowLeftRight} onClick={() => void open(newer, older)}>Swap older and newer</Button>
          <Tip icon={Info}>Only words are compared. Fonts, colors and pictures don&apos;t count.</Tip>
          <Button onClick={close} className="self-start md:hidden">Use other files</Button>
        </>
      )}
      actions={(
        <ActionBar name={summary} detail={<span className="max-md:hidden">Your files do not change</span>}>
          <Button kind="bar-quiet" onClick={close} className={secondAction}>Use other files</Button>
          <SaveButton
            saving={saved.saving} progress={null} disabled={changes.length === 0}
            onClick={() => saved.save(async () => new Blob([changeReport(older.name, newer.name, changes.map((change, index) => ({
              place: `${index + 1}`, before: before.slice(...change.removed).join(" "), after: after.slice(...change.added).join(" "),
            })))], { type: "text/html" }))}
          >
            Save list of changes
          </SaveButton>
        </ActionBar>
      )}
    >
      <section aria-label="Text with changes" className="flex min-w-0 flex-1 flex-col bg-canvas">
        <CanvasBar>
          <span role="status" className="flex-1 font-semibold">{current >= 0 ? `Change ${current + 1} of ${changes.length}` : summary}</span>
          <IconButton label="Previous change" icon={ChevronUp} disabled={changes.length === 0} onClick={() => go(-1)} />
          <IconButton label="Next change" icon={ChevronDown} disabled={changes.length === 0} onClick={() => go(1)} />
        </CanvasBar>
        <div ref={text} tabIndex={0} role="region" aria-label="Text of both versions" className="min-h-0 flex-1 overflow-y-auto px-3 pb-6 -outline-offset-4! lg:px-6">
          <div className="mx-auto max-w-[820px] rounded-xl border border-line bg-surface p-5 leading-relaxed lg:p-8">
            {shown.length === 0 && <p className="text-muted">{onlyChanges ? "Nothing changed." : "Both files are empty."}</p>}
            {shown.map((line, index) => <p key={index} className="mb-3 [overflow-wrap:anywhere]">{line.map(draw)}</p>)}
          </div>
        </div>
      </section>
    </WorkArea>
  );
}
