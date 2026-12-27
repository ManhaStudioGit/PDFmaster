"use client";

import { LoaderCircle, RefreshCw, RotateCcw, RotateCw, Undo2 } from "lucide-react";
import { useState } from "react";
import Button, { IconButton } from "../components/ui/Button";
import FileNameField from "../components/ui/FileNameField";
import Notice from "../components/ui/Notice";
import FinishedView from "../components/workspace/FinishedView";
import { PagePicture } from "../components/workspace/PageFrame";
import PageGrid from "../components/workspace/PageGrid";
import PageView from "../components/workspace/PageView";
import UploadArea from "../components/workspace/UploadArea";
import {
  ActionBar, CanvasBar, FloatingTools, HistoryButtons, PanelTitle, WorkArea, Workspace, mainAction, secondAction,
} from "../components/workspace/Workspace";
import Zoom, { FULL_SIZE } from "../components/workspace/Zoom";
import { loadForSaving } from "../lib/browser";
import { count, pdfFileName, withoutExtension } from "../lib/pageOrder";
import { rotatePages } from "../lib/pdf/pages.ts";
import type { PagePreview } from "../lib/pdfjs";
import { useHandedFiles } from "../lib/handedFiles";
import { findTool } from "../lib/tools";
import { useHistory } from "../lib/useHistory";
import { pageId, usePdfSources } from "../lib/usePdfSources";
import { useSavedFile } from "../lib/useSavedFile";
import { useSelection } from "../lib/useSelection";
import { useSize } from "../lib/useSize";

const TOOL = findTool("/rotate");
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
  const [zoom, setZoom] = useState<number | null>(null);
  const [stageRef, stage] = useSize<HTMLDivElement>();
  const source = sources[0];
  const pages = source ? turns.map((turn, index) => ({ id: pageId(source.id, index), index, turn })) : [];
  const { selected, toggle, select } = useSelection(pages.map((page) => page.id));

  const openFile = async (files: File[], notPdfs: File[]) => {
    reset();
    const [added] = await add(files, notPdfs);
    if (!added) return;
    history.reset(new Array(added.pageCount).fill(0));
    setName(`${withoutExtension(added.file.name)}-rotated`);
    setZoom(null);
  };

  const startOver = () => {
    reset();
    history.reset([]);
    select([]);
    saved.clear();
  };

  useHandedFiles((files) => {
    startOver();
    void openFile(files, []);
  });

  // The pages are set just after the file is opened.
  if (!source || pages.length === 0) {
    return (
      <Workspace tool={TOOL}>
        <UploadArea
          title="Drop a PDF to rotate" description="Turn one page, a few, or the whole file."
          opening={opening} errors={errors} onFiles={openFile} onCancel={startOver}
        />
      </Workspace>
    );
  }

  const fileName = pdfFileName(name, "rotated-document");
  if (saved.finished) {
    return (
      <Workspace tool={TOOL}>
        <FinishedView
          tool={TOOL} {...saved.finished} fileName={fileName} contents={count(pages.length, "page")}
          pages={pages.slice(0, 3).map((page) => ({ preview: previews[page.id], rotation: page.turn }))}
          onBack={saved.clear} onNewFile={startOver}
        />
      </Workspace>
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
  const turnBy = (degrees: number) => change(chosen, (turn) => (turn + degrees) % 360);
  const target = selected.length ? count(selected.length, "page") : "all pages";
  const allSelected = selected.length === pages.length;

  // One page fills the view. Several sit two in a row.
  const columns = chosen.length === 1 ? 1 : 2;
  const fitBox = { width: (stage.width - 64 - (columns - 1) * 48) / columns, height: stage.height - (columns === 1 ? 160 : 200) };
  const fitScale = (page: (typeof pages)[number]) => {
    const preview = previews[page.id];
    if (!preview || !stage.width) return 0;
    const [width, height] = page.turn % 180 ? [preview.height, preview.width] : [preview.width, preview.height];
    return Math.max(0.1, Math.min(fitBox.width / width, fitBox.height / height));
  };

  const settings = (
    <>
      <div>
        <PanelTitle>Select pages</PanelTitle>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button className="px-3.5" onClick={() => selectWhere(() => true)}>All</Button>
          <Button className="px-3.5" onClick={() => selectWhere((page) => page.index % 2 === 0)}>Odd</Button>
          <Button className="px-3.5" onClick={() => selectWhere((page) => page.index % 2 === 1)}>Even</Button>
          <Button
            className="px-3.5" disabled={!pages.some((page) => isSideways(previews[page.id], page.turn))}
            onClick={() => selectWhere((page) => isSideways(previews[page.id], page.turn))}
          >
            Sideways
          </Button>
        </div>
      </div>
      <div className="border-t border-line pt-5">
        <div className="flex min-h-11 items-center justify-between gap-2">
          <PanelTitle>Turned so far</PanelTitle>
          {turned.length > 1 && <Button kind="quiet" className="px-3" onClick={() => change(pages, () => 0)}>Put all back</Button>}
        </div>
        {turned.length === 0
          ? <p className="text-sm text-muted">Nothing yet.</p>
          : (
            <ul className="mt-2 max-h-72 divide-y divide-line overflow-y-auto border-y border-line">
              {turned.map((page) => (
                <li key={page.id} className="flex items-center gap-2.5 py-0.5 pl-3">
                  <span className="font-semibold">Page {page.index + 1}</span>
                  <span className="flex-1 text-sm text-muted">{TURN_NAMES[page.turn]}</span>
                  <IconButton label={`Put page ${page.index + 1} back`} icon={Undo2} onClick={() => change([page], () => 0)} />
                </li>
              ))}
            </ul>
          )}
      </div>
      <FileNameField value={name} onChange={setName} />
      <p className="text-sm text-muted">Turning a page does not lower its quality.</p>
      <Button onClick={startOver} className="self-start lg:hidden">Use another file</Button>
    </>
  );

  return (
    <WorkArea
      tool={TOOL} history={history} settings={settings} saving={saved.saving}
      actions={(
        <ActionBar name={source.file.name} detail={turned.length ? `${turned.length} of ${count(pages.length, "page")} turned` : "No pages turned yet"}>
          <Button kind="bar-quiet" onClick={startOver} disabled={saved.saving} className={secondAction}>Use another file</Button>
          <Button
            kind="bar" icon={saved.saving ? undefined : RotateCw} disabled={turned.length === 0 || saved.saving} className={mainAction}
            onClick={() => saved.save(async () => rotatePages(await loadForSaving(source.file), turns))}
          >
            {saved.saving ? <><LoaderCircle aria-hidden className="size-5 animate-spin" />Saving</> : "Save rotated PDF"}
          </Button>
        </ActionBar>
      )}
    >
      <section aria-label="Pages" className="flex min-w-0 flex-1 flex-col lg:w-[276px] lg:flex-none lg:border-r lg:border-line lg:bg-surface">
        <div className="flex min-h-16 flex-none items-center border-b border-line bg-surface px-4 lg:border-0">
          <h2 className="flex-1 font-heading text-[17px] font-bold tracking-tight">
            {selected.length ? `${count(selected.length, "page")} selected` : "Pages"}
          </h2>
          <Button kind="quiet" className="px-3" onClick={() => selectWhere(() => !allSelected)}>{allSelected ? "Select none" : "Select all"}</Button>
        </div>
        {errors.length > 0 && <div className="p-4 lg:hidden"><Notice messages={errors} onClose={() => setErrors([])} /></div>}
        <div className="min-h-0 flex-1 overflow-y-auto bg-canvas p-4 lg:bg-surface lg:pt-1">
          <PageGrid
            label="Pages to turn" className="grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-2 lg:gap-3" cards
            pages={pages.map((page) => ({
              id: page.id,
              preview: previews[page.id],
              rotation: page.turn,
              selected: selected.includes(page.id),
              label: `Page ${page.index + 1}${page.turn ? `, turned: ${TURN_NAMES[page.turn]}` : ""}`,
              caption: <>{page.index + 1}{page.turn !== 0 && <span className="text-mark">{TURN_NAMES[page.turn]}</span>}</>,
            }))}
            onToggle={toggle}
          />
        </div>
        <div role="toolbar" aria-label={`Turn ${target}`} className="flex flex-none gap-2.5 border-t border-line bg-surface p-4 py-3 lg:hidden">
          {TURNS.map(({ label, degrees, icon: Icon }) => (
            <button
              key={label} type="button" onClick={() => turnBy(degrees)}
              className="flex min-h-16 flex-1 flex-col items-center justify-center gap-1 rounded-xl border border-control font-semibold hover:bg-tint"
            >
              <Icon aria-hidden className="size-[22px] text-brand" />{label}
            </button>
          ))}
        </div>
      </section>

      <section aria-label="Preview" className="relative hidden min-w-0 flex-1 flex-col bg-canvas lg:flex">
        <CanvasBar>
          <PanelTitle>{selected.length ? "Selected pages" : "All pages"}</PanelTitle>
          <span className="flex-1" />
          <HistoryButtons history={history} />
          <Zoom value={zoom} fit={fitScale(chosen[0]) / FULL_SIZE} onChange={setZoom} />
        </CanvasBar>
        {errors.length > 0 && <div className="px-6 pb-3"><Notice messages={errors} onClose={() => setErrors([])} /></div>}
        <div ref={stageRef} tabIndex={0} role="region" aria-label="Page preview" className="min-h-0 flex-1 overflow-auto -outline-offset-4!">
          <ul className={`flex flex-wrap items-center justify-center gap-x-12 gap-y-8 px-8 pb-28 pt-3 ${zoom === null ? "" : "w-max min-w-full max-w-none flex-col"}`}>
            {chosen.map((page) => (
              <li key={page.id} className="relative flex flex-col items-center gap-3">
                <PageView
                  pdf={source.pdf} pageNumber={page.index + 1} preview={previews[page.id]} rotation={page.turn}
                  scale={zoom === null ? fitScale(page) : zoom * FULL_SIZE} label={`Page ${page.index + 1}`}
                />
                {page.turn !== 0 && (
                  <span className="absolute -left-3 bottom-5 w-20 rounded-[10px] bg-surface p-2 text-[13px] text-muted shadow-card">
                    <span className="mb-1 block border border-line"><PagePicture preview={previews[page.id]} /></span>
                    Before
                  </span>
                )}
                <span className="text-sm font-semibold">Page {page.index + 1}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="pointer-events-none absolute inset-x-3 bottom-5 flex justify-center">
          <FloatingTools label={`Turn ${target}`}>
            {TURNS.map(({ label, degrees, icon }) => (
              <Button key={label} kind="quiet" icon={icon} onClick={() => turnBy(degrees)}>{label}</Button>
            ))}
            <Button kind="quiet" icon={Undo2} disabled={!chosen.some((page) => page.turn)} onClick={() => change(chosen, () => 0)}>Put back</Button>
          </FloatingTools>
        </div>
      </section>
    </WorkArea>
  );
}
