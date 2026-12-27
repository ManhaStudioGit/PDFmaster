"use client";

import { ArrowLeft, ArrowRight, Check, CheckCheck, Download, FlipHorizontal2, LoaderCircle, Minus, Move, X } from "lucide-react";
import { useState } from "react";
import Button from "../components/ui/Button";
import FileNameField from "../components/ui/FileNameField";
import Notice from "../components/ui/Notice";
import PageNumbersField from "../components/ui/PageNumbersField";
import FinishedView from "../components/workspace/FinishedView";
import PageGrid from "../components/workspace/PageGrid";
import PageViewer from "../components/workspace/PageViewer";
import ToolStart from "../components/workspace/ToolStart";
import { ActionBar, Fact, PageToolButton, PageTools, PanelTitle, WorkArea, mainAction, secondAction } from "../components/workspace/Workspace";
import { loadForSaving } from "../lib/browser";
import { useHandedFiles } from "../lib/handedFiles";
import { count, idsBetween, moveItems, pdfFileName, stepItems, withoutExtension, type Step } from "../lib/pageOrder";
import { extractPages } from "../lib/pdf/pages.ts";
import { findTool } from "../lib/tools";
import { useHistory } from "../lib/useHistory";
import { pageId, usePdfSources } from "../lib/usePdfSources";
import { useSavedFile } from "../lib/useSavedFile";

const TOOL = findTool("/split");
const STEPS = [
  { title: "Choose a file", text: "Pick it, or drop it on the page." },
  { title: "Tick the pages to keep", text: "Press the pages, or type their numbers." },
  { title: "Save", text: "You get a new PDF. Your original does not change." },
];
const QUESTIONS = [
  { title: "Is my file uploaded?", text: "No. The tool runs in your browser, so the file stays on your device." },
  { title: "Are the other pages really gone?", text: "Yes. Pages you leave out are not in the new file, not even hidden." },
  { title: "What about locked files?", text: "Files with a password can't be split. Remove the password with Unlock PDF first, then choose the new file." },
];

type SplitPage = { id: string; index: number; keep: boolean };

export default function SplitPage() {
  const { sources, previews, opening, errors, setErrors, add, reset } = usePdfSources();
  const history = useHistory<SplitPage[]>([]);
  const pages = history.value;
  const saved = useSavedFile(setErrors);
  const [currentId, setCurrentId] = useState("");
  const [name, setName] = useState("");
  const [viewed, setViewed] = useState<string | null>(null);
  const source = sources[0];

  const openFile = async (files: File[], notPdfs: File[]) => {
    reset();
    const [added] = await add(files, notPdfs);
    if (!added) return;
    history.reset(Array.from({ length: added.pageCount }, (_, index) => ({ id: pageId(added.id, index), index, keep: true })));
    setCurrentId(pageId(added.id, 0));
    setName(`${withoutExtension(added.file.name)}-pages`);
  };

  const startOver = () => {
    reset();
    history.reset([]);
    setViewed(null);
    saved.clear();
  };

  useHandedFiles((files) => {
    startOver();
    void openFile(files, []);
  });

  // The pages are set just after the file is opened.
  if (!source || pages.length === 0) {
    return (
      <ToolStart
        tool={TOOL} intro="Keep only the pages you need, as a new PDF." steps={STEPS} questions={QUESTIONS}
        next={["/merge", "/rotate", "/compress", "/protect-pdf"]}
        upload={{
          title: "Drop your PDF here", description: "Choose one file. You pick the pages next.",
          opening, errors, onFiles: openFile, onCancel: startOver,
        }}
      />
    );
  }

  const fileName = pdfFileName(name, "split-document");
  const kept = pages.filter((page) => page.keep);
  if (saved.finished) {
    return (
      <FinishedView
        tool={TOOL} {...saved.finished} fileName={fileName} contents={count(kept.length, "page")}
        pages={kept.slice(0, 1).map((page) => ({ preview: previews[page.id] }))}
        onBack={saved.clear} onNewFile={startOver}
      />
    );
  }

  const position = Math.max(0, pages.findIndex((page) => page.id === currentId));
  const current = pages[position];
  const number = current.index + 1;

  const setKeep = (rule: (page: SplitPage) => boolean) => history.change((prev) => {
    const next = prev.map((page) => ({ ...page, keep: rule(page) }));
    return next.some((page, index) => page.keep !== prev[index].keep) ? next : prev;
  });
  const toggle = (id: string, range: boolean) => {
    // Shift does to every page in between what it does to this one.
    const ids = new Set(range ? idsBetween(pages.map((page) => page.id), current.id, id) : [id]);
    const keep = !pages.find((page) => page.id === id)!.keep;
    setKeep((page) => (ids.has(page.id) ? keep : page.keep));
    setCurrentId(id);
  };
  const step = (id: string, where: Step) => {
    history.change((prev) => stepItems(prev, [id], where));
    setCurrentId(id);
  };

  const look = (id: string | null) => {
    setViewed(id);
    if (id) setCurrentId(id);
  };

  const settings = (
    <>
      <div>
        <PanelTitle>Pages to keep</PanelTitle>
        <div className="mt-3">
          <PageNumbersField
            label="Page numbers" value={kept.map((page) => page.index + 1)} last={pages.length}
            onChange={(numbers) => setKeep((page) => numbers.includes(page.index + 1))}
          />
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <Button onClick={() => setKeep((page) => page.index % 2 === 0)}>Odd pages</Button>
          <Button onClick={() => setKeep((page) => page.index % 2 === 1)}>Even pages</Button>
        </div>
      </div>
      <div>
        <h3 className="mb-1.5 font-semibold">Move page {number}</h3>
        <div className="grid grid-cols-2 gap-2">
          <Button icon={ArrowLeft} disabled={position === 0} onClick={() => step(current.id, "earlier")}>Earlier</Button>
          <Button icon={ArrowRight} disabled={position === pages.length - 1} onClick={() => step(current.id, "later")}>Later</Button>
        </div>
      </div>
      <div>
        <PanelTitle>Your new PDF</PanelTitle>
        <div className="mt-3"><FileNameField value={name} onChange={setName} /></div>
        <dl className="mt-3">
          <Fact label="Pages">{kept.length}</Fact>
          <Fact label="Left out">{pages.length - kept.length}</Fact>
        </dl>
      </div>
      <p className="flex gap-2.5 text-sm text-muted">
        <Move aria-hidden className="size-[18px] flex-none text-accent" />
        Drag a page to move it, or use the arrow keys with Alt.
      </p>
      <Button onClick={startOver} className="self-start md:hidden">Use another file</Button>
    </>
  );

  return (
    <WorkArea
      tool={TOOL} history={history} settings={settings} saving={saved.saving}
      actions={(
        <ActionBar
          name={`${kept.length} of ${count(pages.length, "page")} kept`}
          detail={kept.length === 0 ? "Keep at least one page" : <span className="max-md:hidden">Your original file does not change</span>}
        >
          <Button kind="bar-quiet" onClick={startOver} disabled={saved.saving} className={secondAction}>Use another file</Button>
          <Button
            kind="bar" icon={saved.saving ? undefined : Download} disabled={kept.length === 0 || saved.saving} className={mainAction}
            onClick={() => saved.save(async () => extractPages(await loadForSaving(source.file), kept.map((page) => page.index)))}
          >
            {saved.saving ? <><LoaderCircle aria-hidden className="size-5 animate-spin" />Saving</> : `Save ${count(kept.length, "page")}`}
          </Button>
        </ActionBar>
      )}
    >
      <section aria-label="Pages" className="flex min-w-0 flex-1 flex-col bg-canvas">
        {errors.length > 0 && <div className="flex-none px-4 pt-4 lg:px-7"><Notice messages={errors} onClose={() => setErrors([])} /></div>}
        <PageTools label="All pages" title={`${kept.length} kept`}>
          <PageToolButton icon={CheckCheck} label="Keep all" onClick={() => setKeep(() => true)} />
          <PageToolButton icon={X} label="Keep none" onClick={() => setKeep(() => false)} />
          <PageToolButton icon={FlipHorizontal2} label="Swap" onClick={() => setKeep((page) => !page.keep)} />
        </PageTools>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-8 pt-3 lg:px-7">
          <PageGrid
            label="Pages to keep"
            className="grid-cols-2 gap-[18px] md:grid-cols-3 lg:grid-cols-[repeat(auto-fill,minmax(180px,1fr))] lg:gap-6"
            pages={pages.map((page) => ({
              id: page.id,
              preview: previews[page.id],
              selected: page.keep,
              faint: !page.keep,
              label: `Page ${page.index + 1}`,
              caption: `Page ${page.index + 1}`,
              status: page.keep ? "Keep" : "Left out",
            }))}
            onToggle={toggle} onLook={look}
            move={{
              group: (id) => [id],
              onDrop: (id, overId) => {
                history.change((prev) => moveItems(prev, [id], id, overId));
                setCurrentId(id);
              },
              onStep: step,
            }}
          />
        </div>
      </section>

      <PageViewer
        pages={pages.map((page) => ({ id: page.id, pdf: source.pdf, pageNumber: page.index + 1, preview: previews[page.id] }))}
        viewedId={viewed} onView={look}
      >
        <Button kind={current.keep ? "secondary" : "primary"} icon={current.keep ? Minus : Check} onClick={() => toggle(current.id, false)}>
          {current.keep ? "Leave this page out" : "Keep this page"}
        </Button>
      </PageViewer>
    </WorkArea>
  );
}
