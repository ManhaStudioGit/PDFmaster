"use client";

import { Download, ListChecks, LoaderCircle, RefreshCw, RotateCcw, RotateCw, Undo2 } from "lucide-react";
import { useState } from "react";
import Button, { IconButton } from "../components/ui/Button";
import FileNameField from "../components/ui/FileNameField";
import Notice from "../components/ui/Notice";
import PageNumbersField from "../components/ui/PageNumbersField";
import FinishedView from "../components/workspace/FinishedView";
import { PagePicture } from "../components/workspace/PageFrame";
import PageGrid from "../components/workspace/PageGrid";
import PageViewer from "../components/workspace/PageViewer";
import ToolStart from "../components/workspace/ToolStart";
import { ActionBar, PageToolButton, PageTools, PanelTitle, WorkArea, mainAction, secondAction } from "../components/workspace/Workspace";
import { loadForSaving } from "../lib/browser";
import { useHandedFiles } from "../lib/handedFiles";
import { count, pdfFileName, withoutExtension } from "../lib/pageOrder";
import { rotatePages } from "../lib/pdf/pages.ts";
import type { PagePreview } from "../lib/pdfjs";
import { findTool } from "../lib/tools";
import { useHistory } from "../lib/useHistory";
import { pageId, usePdfSources } from "../lib/usePdfSources";
import { useSavedFile } from "../lib/useSavedFile";
import { useSelection } from "../lib/useSelection";

const TOOL = findTool("/rotate");
const STEPS = [
  { title: "Choose a file", text: "Pick it, or drop it on the page." },
  { title: "Turn the pages", text: "Turn all of them, or select a few first." },
  { title: "Save", text: "You get a new PDF. Your original does not change." },
];
const QUESTIONS = [
  { title: "Is my file uploaded?", text: "No. The tool runs in your browser, so the file stays on your device." },
  { title: "Does turning lower the quality?", text: "No. Only the direction of the page changes. Text and pictures stay as they are." },
  { title: "What about locked files?", text: "Files with a password can't be turned. Remove the password with Unlock PDF first, then choose the new file." },
];
const TURN_NAMES: Record<number, string> = { 90: "90° right", 180: "Half turn", 270: "90° left" };
const TURNS = [
  { label: "Left", degrees: 270, icon: RotateCcw },
  { label: "Right", degrees: 90, icon: RotateCw },
  { label: "Half turn", degrees: 180, icon: RefreshCw },
];

export default function RotatePage() {
  const { sources, previews, opening, errors, setErrors, add, reset } = usePdfSources();
  /** How far each page is turned clockwise, in degrees. */
  const history = useHistory<number[]>([]);
  const turns = history.value;
  const saved = useSavedFile(setErrors);
  const [name, setName] = useState("");
  const [viewed, setViewed] = useState<string | null>(null);
  const source = sources[0];
  const pages = source ? turns.map((turn, index) => ({ id: pageId(source.id, index), index, turn })) : [];
  const { selected, toggle, select } = useSelection(pages.map((page) => page.id));

  const openFile = async (files: File[], notPdfs: File[]) => {
    reset();
    const [added] = await add(files, notPdfs);
    if (!added) return;
    history.reset(new Array(added.pageCount).fill(0));
    setName(`${withoutExtension(added.file.name)}-rotated`);
  };

  const startOver = () => {
    reset();
    history.reset([]);
    select([]);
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
        tool={TOOL} intro="Turn one page, a few, or the whole file." steps={STEPS} questions={QUESTIONS}
        next={["/merge", "/split", "/page-numbers", "/compress"]}
        upload={{
          title: "Drop your PDF here", description: "Choose one file. You turn the pages next.",
          opening, errors, onFiles: openFile, onCancel: startOver,
        }}
      />
    );
  }

  const fileName = pdfFileName(name, "rotated-document");
  if (saved.finished) {
    return (
      <FinishedView
        tool={TOOL} {...saved.finished} fileName={fileName} contents={count(pages.length, "page")}
        pages={pages.slice(0, 1).map((page) => ({ preview: previews[page.id], rotation: page.turn }))}
        onBack={saved.clear} onNewFile={startOver}
      />
    );
  }

  const chosen = selected.length ? pages.filter((page) => selected.includes(page.id)) : pages;
  const turned = pages.filter((page) => page.turn);
  const selectWhere = (rule: (page: (typeof pages)[number]) => boolean) => select(pages.filter(rule).map((page) => page.id));
  const isSideways = (preview: PagePreview | undefined, turn: number) =>
    preview !== undefined && preview.width !== preview.height && (preview.width > preview.height) !== (turn % 180 !== 0);

  const change = (targets: typeof pages, next: (turn: number) => number) => {
    const indices = new Set(targets.map((page) => page.index));
    history.change((prev) => {
      const after = prev.map((turn, index) => (indices.has(index) ? next(turn) : turn));
      return after.some((turn, index) => turn !== prev[index]) ? after : prev;
    });
  };
  const allSelected = selected.length === pages.length;
  const viewedPage = pages.find((page) => page.id === viewed);

  const settings = (
    <>
      <div>
        <PanelTitle>Select pages</PanelTitle>
        <div className="mt-3">
          <PageNumbersField
            label="Page numbers" value={pages.filter((page) => selected.includes(page.id)).map((page) => page.index + 1)} last={pages.length}
            onChange={(numbers) => selectWhere((page) => numbers.includes(page.index + 1))}
          />
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <Button onClick={() => selectWhere((page) => page.index % 2 === 0)}>Odd pages</Button>
          <Button onClick={() => selectWhere((page) => page.index % 2 === 1)}>Even pages</Button>
          <Button
            className="col-span-2" disabled={!pages.some((page) => isSideways(previews[page.id], page.turn))}
            onClick={() => selectWhere((page) => isSideways(previews[page.id], page.turn))}
          >
            Sideways pages
          </Button>
        </div>
      </div>
      <div>
        <div className="flex min-h-11 items-center justify-between gap-2">
          <PanelTitle>Turned so far</PanelTitle>
          {turned.length > 1 && <Button kind="quiet" className="-mr-3 px-3" onClick={() => change(pages, () => 0)}>Put all back</Button>}
        </div>
        {turned.length === 0
          ? <p className="text-muted">Nothing yet.</p>
          : (
            <ul className="max-h-72 overflow-y-auto">
              {turned.map((page) => (
                <li key={page.id} className="flex items-center gap-2.5 border-b border-line py-0.5">
                  <span className="font-semibold">Page {page.index + 1}</span>
                  <span className="flex-1 text-sm text-muted">{TURN_NAMES[page.turn]}</span>
                  <IconButton label={`Put page ${page.index + 1} back`} icon={Undo2} onClick={() => change([page], () => 0)} />
                </li>
              ))}
            </ul>
          )}
      </div>
      <div>
        <PanelTitle>Your new PDF</PanelTitle>
        <div className="mt-3"><FileNameField value={name} onChange={setName} /></div>
        <p className="mt-2.5 text-sm text-muted">Turning a page does not lower its quality.</p>
      </div>
      <Button onClick={startOver} className="self-start md:hidden">Use another file</Button>
    </>
  );

  return (
    <WorkArea
      tool={TOOL} history={history} settings={settings} saving={saved.saving}
      actions={(
        <ActionBar
          name={turned.length ? `${turned.length} of ${count(pages.length, "page")} turned` : "No pages turned yet"}
          detail={<span className="max-md:hidden">Your original file does not change</span>}
        >
          <Button kind="bar-quiet" onClick={startOver} disabled={saved.saving} className={secondAction}>Use another file</Button>
          <Button
            kind="bar" icon={saved.saving ? undefined : Download} disabled={turned.length === 0 || saved.saving} className={mainAction}
            onClick={() => saved.save(async () => rotatePages(await loadForSaving(source.file), turns))}
          >
            {saved.saving ? <><LoaderCircle aria-hidden className="size-5 animate-spin" />Saving</> : "Save PDF"}
          </Button>
        </ActionBar>
      )}
    >
      <section aria-label="Pages" className="flex min-w-0 flex-1 flex-col bg-canvas">
        {errors.length > 0 && <div className="flex-none px-4 pt-4 lg:px-7"><Notice messages={errors} onClose={() => setErrors([])} /></div>}
        <PageTools label="Turn pages" title={selected.length ? `${selected.length} selected` : "All pages"}>
          {TURNS.map(({ label, degrees, icon }) => (
            <PageToolButton key={label} icon={icon} label={label} onClick={() => change(chosen, (turn) => (turn + degrees) % 360)} />
          ))}
          <PageToolButton icon={Undo2} label="Put back" disabled={!chosen.some((page) => page.turn)} onClick={() => change(chosen, () => 0)} />
          <PageToolButton icon={ListChecks} label={allSelected ? "Select none" : "Select all"} onClick={() => selectWhere(() => !allSelected)} />
        </PageTools>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-8 pt-3 lg:px-7">
          <PageGrid
            label="Pages to turn"
            className="grid-cols-2 gap-[18px] md:grid-cols-3 lg:grid-cols-[repeat(auto-fill,minmax(180px,1fr))] lg:gap-6"
            pages={pages.map((page) => {
              const isSelected = selected.includes(page.id);
              return {
                id: page.id,
                preview: previews[page.id],
                rotation: page.turn,
                selected: isSelected,
                label: `Page ${page.index + 1}`,
                caption: `Page ${page.index + 1}`,
                status: page.turn ? TURN_NAMES[page.turn] : isSelected ? "Selected" : undefined,
              };
            })}
            onToggle={toggle} onLook={setViewed}
          />
        </div>
      </section>

      <PageViewer
        pages={pages.map((page) => ({ id: page.id, pdf: source.pdf, pageNumber: page.index + 1, preview: previews[page.id], rotation: page.turn }))}
        viewedId={viewed} onView={setViewed}
        corner={viewedPage && viewedPage.turn !== 0 && (
          <span className="block w-20 rounded-[10px] bg-surface p-2 text-[13px] text-muted shadow-card">
            <span className="mb-1 block border border-line"><PagePicture preview={previews[viewedPage.id]} /></span>
            Before
          </span>
        )}
      >
        {viewedPage && TURNS.slice(0, 2).map(({ label, degrees, icon }) => (
          <Button key={label} icon={icon} onClick={() => change([viewedPage], (turn) => (turn + degrees) % 360)}>{label}</Button>
        ))}
      </PageViewer>
    </WorkArea>
  );
}
