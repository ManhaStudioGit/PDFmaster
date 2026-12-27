"use client";

import { ArrowLeftRight, Info } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import Button from "../components/ui/Button";
import { Choices } from "../components/ui/Controls";
import Notice from "../components/ui/Notice";
import FinishedView from "../components/workspace/FinishedView";
import { DocumentPage } from "../components/workspace/DocumentPane";
import ToolStart from "../components/workspace/ToolStart";
import { ActionBar, Fact, PanelTitle, SaveButton, Tip, Warning, WorkArea, secondAction } from "../components/workspace/Workspace";
import { differentAreas } from "../lib/comparePictures";
import { diffWords } from "../lib/diff.ts";
import { changeReport } from "../lib/changeReport.ts";
import { useHandedFiles } from "../lib/handedFiles";
import { count, withoutExtension } from "../lib/pageOrder";
import type { Box } from "../lib/pdf/geometry.ts";
import { joinBoxes, wordsOnPage, type PageWord } from "../lib/pdf/pageWords.ts";
import { pageSizes } from "../lib/pdfjs";
import { findTool } from "../lib/tools";
import { pageId, usePdfSources, type PdfSource } from "../lib/usePdfSources";
import { useSavedFile } from "../lib/useSavedFile";
import { useSize } from "../lib/useSize";
import { useTwoFiles } from "../lib/useTwoFiles";
import { readPieces } from "../lib/wordFile";

const TOOL = findTool("/compare-pdf");
const STEPS = [
  { title: "Choose two files", text: "The older and the newer version." },
  { title: "See the changes", text: "Both versions stand side by side, with every change marked." },
  { title: "Save a list", text: "Keep a list of the changes, if you need one." },
];
const QUESTIONS = [
  { title: "Are my files uploaded?", text: "No. The tool runs in your browser, so both files stay on your device." },
  { title: "Words or looks?", text: "\"Words\" finds changed text, even when lines moved. \"Looks\" finds anything that looks different on the same page." },
  { title: "What about scans?", text: "Scans have no words to compare, so use \"Looks\" for them." },
];
const GAP = 16;

type Version = { sizes: { width: number; height: number }[]; words: PageWord[][] };
type Mark = { page: number; box: Box };
type Found = { id: number; before: string; after: string; removed: Mark[]; added: Mark[]; page: number };

async function readVersion({ pdf }: PdfSource): Promise<Version> {
  const words: PageWord[][] = [];
  for (let number = 1; number <= pdf.numPages; number++) words.push(...wordsOnPage(await readPieces(pdf, number), number - 1));
  return { sizes: await pageSizes(pdf), words };
}

export default function ComparePage() {
  const { sources, previews, opening, errors, setErrors, add, reset } = usePdfSources({ forEditing: false });
  const [versions, setVersions] = useState<{ key: string; list: [Version, Version] } | null>(null);
  const [mode, setMode] = useState<"words" | "looks">("words");
  const [side, setSide] = useState<"older" | "newer">("newer");
  /** By page number, from 0. */
  const [areas, setAreas] = useState<{ key: string; pages: Box[][] }>({ key: "", pages: [] });
  const [chosen, setChosen] = useState<number | null>(null);
  const saved = useSavedFile(setErrors);
  const [measure, stage] = useSize<HTMLDivElement>();
  const list = useRef<HTMLDivElement>(null);
  const [older, newer] = sources;
  const key = older && newer ? `${older.id} ${newer.id}` : "";

  const two = useTwoFiles((before, after) => {
    reset();
    setChosen(null);
    void add([before, after]);
  });
  const close = () => {
    reset();
    two.reset();
    saved.clear();
    setVersions(null);
    setChosen(null);
  };
  useHandedFiles((files) => two.add(files));

  useEffect(() => {
    if (!older || !newer) return;
    let cancelled = false;
    Promise.all([readVersion(older), readVersion(newer)])
      .then((read) => { if (!cancelled) setVersions({ key, list: read }); })
      .catch((error) => console.error(error));
    return () => { cancelled = true; };
  }, [older, newer, key]);

  useEffect(() => {
    if (mode !== "looks" || !older || !newer) return;
    let cancelled = false;
    void (async () => {
      const pages: Box[][] = [];
      for (let number = 1; number <= Math.min(older.pageCount, newer.pageCount); number++) {
        try {
          pages.push(await differentAreas(older.pdf, newer.pdf, number));
        } catch (error) {
          if (!cancelled) console.error(error);
          pages.push([]);
        }
        if (cancelled) return;
        setAreas({ key, pages: [...pages] });
      }
    })();
    return () => { cancelled = true; };
  }, [mode, older, newer, key]);

  const read = versions?.key === key ? versions.list : null;
  const changes = useMemo((): Found[] => {
    if (!read) return [];
    const [before, after] = read.map((version) => version.words.flat());
    const texts = read.map((version) => version.words.map((line) => line.map((word) => word.text)));
    return diffWords(texts[0], texts[1]).map(({ removed, added }, id) => {
      const [gone, come] = [before.slice(...removed), after.slice(...added)];
      return {
        id, before: gone.map((word) => word.text).join(" "), after: come.map((word) => word.text).join(" "),
        removed: joinBoxes(gone), added: joinBoxes(come), page: come[0]?.page ?? after[added[0]]?.page ?? gone[0].page,
      };
    });
  }, [read]);

  if (!older || !newer) {
    // Only one of the two could be opened.
    const half = older && !opening ? ["Choose both files again."] : [];
    return (
      <ToolStart
        tool={TOOL} intro="See every change between two versions." steps={STEPS} questions={QUESTIONS}
        next={["/compare-documents", "/merge", "/redact-pdf", "/pdf-to-word"]}
        upload={{ ...two.words, multiple: true, opening, errors: [...two.problems, ...errors, ...half], onFiles: two.add, onCancel: close }}
      />
    );
  }

  const noWords = read !== null && read.some((version) => version.words.length === 0);
  const looked = areas.key === key ? areas.pages : [];
  const shared = Math.min(older.pageCount, newer.pageCount);
  const looking = mode === "looks" && looked.length < shared;
  const differentPages = looked.flatMap((boxes, index) => (boxes.length ? [index] : []));
  const total = mode === "words" ? changes.length : differentPages.length;
  const summary = mode === "words"
    ? read ? (total ? count(total, "change") : "No changed words") : "Comparing"
    : looking ? `Comparing page ${looked.length + 1} of ${shared}` : total ? `${total === 1 ? "1 page looks" : `${total} pages look`} different` : "The pages look the same";

  if (saved.finished) {
    return (
      <FinishedView
        tool={TOOL} {...saved.finished} kind="list" fileName={`${withoutExtension(newer.file.name)}-changes.html`} contents={summary} pages={[]}
        backLabel="Back to the pages" onBack={saved.clear} onNewFile={close}
      >
        <p className="text-muted">Open the list in your browser. You can print it or send it on.</p>
      </FinishedView>
    );
  }

  const show = (page: number, id: number | null = null) => {
    setChosen(id);
    list.current?.querySelector(`[data-row="${page}"]`)?.scrollIntoView({ block: "start" });
  };
  const wide = stage.width >= 640;
  const sides = wide ? ["older", "newer"] as const : [side] as const;
  const columnWidth = Math.max(0, (stage.width - 32 - (wide ? GAP : 0)) / sides.length);

  const drawPage = (which: "older" | "newer", index: number) => {
    const at = which === "older" ? 0 : 1;
    const source = [older, newer][at];
    const size = read?.[at].sizes[index] ?? previews[pageId(source.id, index)];
    if (index >= source.pageCount) {
      return <div className="grid min-h-40 place-items-center rounded-[3px] border-2 border-dashed border-line p-4 text-center text-muted">No page {index + 1} in the {which} version</div>;
    }
    if (!size || columnWidth === 0) return <div className="aspect-[1/1.414] animate-pulse rounded-[3px] bg-surface" />;
    const scale = Math.min(columnWidth / size.width, 1.6);
    const color = which === "older" ? "bg-[#a8172f]/20 outline-[#a8172f]" : "bg-[#17693b]/20 outline-[#17693b]";
    const marks = mode === "words"
      ? changes.flatMap((change) => (which === "older" ? change.removed : change.added).filter((mark) => mark.page === index).map(({ box }) => ({
        id: change.id, box: { x: box.x / size.width, y: box.y / size.height, width: box.width / size.width, height: box.height / size.height },
      })))
      : (looked[index] ?? []).map((box) => ({ id: -1, box }));
    return (
      <DocumentPage page={{ id: pageId(source.id, index), index, width: size.width, height: size.height }} scale={scale} pdf={source.pdf} preview={previews[pageId(source.id, index)]}>
        {marks.map(({ id, box }, order) => (
          <span
            key={order} aria-hidden className={`absolute rounded-[2px] ${color} ${id === chosen && id >= 0 ? "outline-3" : "outline-1"}`}
            style={{ left: `${box.x * 100}%`, top: `${box.y * 100}%`, width: `${box.width * 100}%`, height: `${box.height * 100}%` }}
          />
        ))}
      </DocumentPage>
    );
  };

  const changeButton = "block w-full rounded-lg border-b border-line px-2 py-2.5 text-left hover:bg-tint aria-pressed:bg-tint";
  const settings = (
    <>
      <Choices
        label="Compare" value={mode} onChange={(next) => { setMode(next); setChosen(null); }} columns={2}
        options={[{ value: "words", label: "Words" }, { value: "looks", label: "Looks" }]}
      />
      {mode === "words" && noWords && <Warning>There is no text in one of the files, so it looks like a scan. Compare the looks instead.</Warning>}
      <div>
        <PanelTitle>{summary}</PanelTitle>
        <ul className="-mx-2 mt-2">
          {mode === "words" && changes.slice(0, 300).map((change) => (
            <li key={change.id}>
              <button type="button" aria-pressed={change.id === chosen} onClick={() => show(change.page, change.id)} className={changeButton}>
                <span className="block text-sm text-muted">Page {change.page + 1}</span>
                {change.before && <del className="line-clamp-3 text-danger [overflow-wrap:anywhere]">{change.before}</del>}
                {change.after && <ins className="line-clamp-3 font-semibold text-success no-underline [overflow-wrap:anywhere]">{change.after}</ins>}
              </button>
            </li>
          ))}
          {mode === "looks" && differentPages.map((page) => (
            <li key={page}>
              <button type="button" onClick={() => show(page)} className={changeButton}>
                <span className="font-semibold">Page {page + 1}</span> <span className="text-muted">{count(looked[page].length, "place")}</span>
              </button>
            </li>
          ))}
        </ul>
        {changes.length > 300 && mode === "words" && <p className="mt-2 text-sm text-muted">The first 300 are listed here. All of them are marked, and in the saved list.</p>}
      </div>
      <dl>
        <Fact label="Older">{count(older.pageCount, "page")}</Fact>
        <Fact label="Newer">{count(newer.pageCount, "page")}</Fact>
      </dl>
      <Tip icon={Info}>Red is what is gone from the older version. Green is what is new.</Tip>
      <Button icon={ArrowLeftRight} onClick={() => { const [a, b] = [older.file, newer.file]; reset(); setChosen(null); void add([b, a]); }}>Swap older and newer</Button>
      <Button onClick={close} className="self-start md:hidden">Use other files</Button>
    </>
  );

  return (
    <WorkArea
      tool={TOOL} settings={settings} saving={saved.saving}
      quick={<Choices label="Version shown" hideLabel columns={2} value={side} onChange={setSide} options={[{ value: "older", label: "Older" }, { value: "newer", label: "Newer" }]} />}
      actions={(
        <ActionBar name={summary} detail={<span className="max-md:hidden">Your files do not change</span>}>
          <Button kind="bar-quiet" onClick={close} className={secondAction}>Use other files</Button>
          <SaveButton
            saving={saved.saving} progress={null} disabled={changes.length === 0}
            onClick={() => saved.save(async () => new Blob([changeReport(older.file.name, newer.file.name, changes.map((change) => ({ ...change, place: `Page ${change.page + 1}` })))], { type: "text/html" }))}
          >
            Save list of changes
          </SaveButton>
        </ActionBar>
      )}
    >
      <section aria-label="Both versions" className="flex min-w-0 flex-1 flex-col bg-canvas">
        {errors.length > 0 && <div className="flex-none px-4 pt-4"><Notice messages={errors} onClose={() => setErrors([])} /></div>}
        <div ref={measure} className="min-h-0 flex-1">
          <div ref={list} tabIndex={0} role="region" aria-label="Pages of both versions" className="h-full overflow-y-auto px-4 pb-10 -outline-offset-4!" style={{ maxHeight: stage.height || undefined }}>
            <div className={`sticky top-0 z-10 grid bg-canvas py-3 font-semibold ${wide ? "grid-cols-2 gap-4" : ""}`}>
              {sides.map((which) => <p key={which} className="truncate">{which === "older" ? "Older" : "Newer"}: <span className="font-normal text-muted">{(which === "older" ? older : newer).file.name}</span></p>)}
            </div>
            {Array.from({ length: Math.max(older.pageCount, newer.pageCount) }, (_, index) => (
              <div key={index} data-row={index} className={`grid scroll-mt-12 items-start pb-6 ${wide ? "grid-cols-2 gap-4" : ""}`}>
                {sides.map((which) => <div key={which} className="min-w-0">{drawPage(which, index)}</div>)}
              </div>
            ))}
          </div>
        </div>
      </section>
    </WorkArea>
  );
}
