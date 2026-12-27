"use client";

import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, LoaderCircle, Minus, Scissors } from "lucide-react";
import { useState } from "react";
import Button, { IconButton } from "../components/ui/Button";
import FileNameField from "../components/ui/FileNameField";
import Notice from "../components/ui/Notice";
import FinishedView from "../components/workspace/FinishedView";
import PageGrid from "../components/workspace/PageGrid";
import PageView from "../components/workspace/PageView";
import UploadArea from "../components/workspace/UploadArea";
import {
  ActionBar, CanvasBar, HistoryButtons, PanelTitle, WorkArea, Workspace, mainAction, secondAction,
} from "../components/workspace/Workspace";
import Zoom, { FULL_SIZE } from "../components/workspace/Zoom";
import { loadForSaving } from "../lib/browser";
import { count, idsBetween, moveItems, pageRanges, pdfFileName, stepItems, withoutExtension, type Step } from "../lib/pageOrder";
import { extractPages } from "../lib/pdf/pages.ts";
import { useHandedFiles } from "../lib/handedFiles";
import { findTool } from "../lib/tools";
import { useHistory } from "../lib/useHistory";
import { pageId, usePdfSources } from "../lib/usePdfSources";
import { useSavedFile } from "../lib/useSavedFile";
import { useSize } from "../lib/useSize";

const TOOL = findTool("/split");

type SplitPage = { id: string; index: number; keep: boolean };

export default function SplitPage() {
  const { sources, previews, opening, errors, setErrors, add, reset } = usePdfSources();
  const history = useHistory<SplitPage[]>([]);
  const pages = history.value;
  const saved = useSavedFile(setErrors);
  const [currentId, setCurrentId] = useState("");
  const [name, setName] = useState("");
  const [zoom, setZoom] = useState<number | null>(null);
  const [stageRef, stage] = useSize<HTMLDivElement>();
  const source = sources[0];

  const openFile = async (files: File[], notPdfs: File[]) => {
    reset();
    const [added] = await add(files, notPdfs);
    if (!added) return;
    history.reset(Array.from({ length: added.pageCount }, (_, index) => ({ id: pageId(added.id, index), index, keep: true })));
    setCurrentId(pageId(added.id, 0));
    setName(`${withoutExtension(added.file.name)}-pages`);
    setZoom(null);
  };

  const startOver = () => {
    reset();
    history.reset([]);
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
          title="Drop a PDF to split" description="Pick the pages you need and save them as a new file."
          opening={opening} errors={errors} onFiles={openFile} onCancel={startOver}
        />
      </Workspace>
    );
  }

  const fileName = pdfFileName(name, "split-document");
  const kept = pages.filter((page) => page.keep);
  if (saved.finished) {
    return (
      <Workspace tool={TOOL}>
        <FinishedView
          tool={TOOL} {...saved.finished} fileName={fileName} contents={count(kept.length, "page")}
          pages={kept.slice(0, 3).map((page) => ({ preview: previews[page.id] }))}
          onBack={saved.clear} onNewFile={startOver}
        />
      </Workspace>
    );
  }

  const position = Math.max(0, pages.findIndex((page) => page.id === currentId));
  const current = pages[position];
  const number = current.index + 1;
  const preview = previews[current.id];
  const fitScale = preview && stage.width
    ? Math.min((stage.width - 64) / preview.width, (stage.height - 112) / preview.height)
    : 0;
  const summary = `${kept.length} of ${count(pages.length, "page")}`;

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

  const strip = (
    <div aria-hidden className="flex gap-1 overflow-hidden">
      {pages.length <= 40
        ? pages.map((page) => <span key={page.id} className={`h-2.5 min-w-0 flex-1 rounded lg:h-8 lg:rounded-md ${page.keep ? "bg-brand" : "bg-line"}`} />)
        : (
          <span className="h-2.5 flex-1 overflow-hidden rounded bg-line lg:h-8">
            <span className="block h-full bg-brand" style={{ width: `${(kept.length / pages.length) * 100}%` }} />
          </span>
        )}
    </div>
  );
  const ranges = pageRanges(kept.map((page) => page.index + 1)) || "None";
  const moveButtons = (
    <div className="flex gap-2">
      <Button icon={ArrowLeft} disabled={position === 0} onClick={() => step(current.id, "earlier")} className="flex-1 px-3">Earlier</Button>
      <Button icon={ArrowRight} disabled={position === pages.length - 1} onClick={() => step(current.id, "later")} className="flex-1 px-3">Later</Button>
    </div>
  );
  const settings = (
    <>
      <div className="max-lg:hidden">
        <PanelTitle>Pages to keep</PanelTitle>
        <div className="mt-5">{strip}</div>
        <p className="mt-3 max-h-40 overflow-y-auto break-words font-heading text-[28px] font-bold leading-tight tracking-tight">{ranges}</p>
        <p className="mt-1 text-sm text-muted">{summary} will be in the new file</p>
      </div>
      <div>
        <h3 className="mb-2 text-sm font-semibold">Quick picks</h3>
        <div className="flex flex-wrap gap-2">
          <Button className="px-3.5" onClick={() => setKeep((page) => page.index % 2 === 0)}>Odd</Button>
          <Button className="px-3.5" onClick={() => setKeep((page) => page.index % 2 === 1)}>Even</Button>
          <Button className="px-3.5" onClick={() => setKeep((page) => !page.keep)}>Swap</Button>
        </div>
      </div>
      <div>
        <h3 className="mb-2 text-sm font-semibold">Move page {number}</h3>
        {moveButtons}
        <p className="mt-2 text-sm text-muted">You can also drag pages into a new order.</p>
      </div>
      <FileNameField value={name} onChange={setName} />
      <p className="text-sm text-muted">Your original file does not change.</p>
      <Button onClick={startOver} className="self-start lg:hidden">Use another file</Button>
    </>
  );

  return (
    <WorkArea
      tool={TOOL} history={history} settings={settings} saving={saved.saving}
      actions={(
        <ActionBar name={source.file.name} detail={kept.length ? `${summary} kept` : "Keep at least one page"}>
          <Button kind="bar-quiet" onClick={startOver} disabled={saved.saving} className={secondAction}>Use another file</Button>
          <Button
            kind="bar" icon={saved.saving ? undefined : Scissors} disabled={kept.length === 0 || saved.saving} className={mainAction}
            onClick={() => saved.save(async () => extractPages(await loadForSaving(source.file), kept.map((page) => page.index)))}
          >
            {saved.saving ? <><LoaderCircle aria-hidden className="size-5 animate-spin" />Saving</> : `Save ${count(kept.length, "page")}`}
          </Button>
        </ActionBar>
      )}
    >
      <section aria-label="Pages" className="flex min-w-0 flex-1 flex-col lg:w-[276px] lg:flex-none lg:border-r lg:border-line lg:bg-surface">
        <div className="flex-none border-b border-line bg-surface px-4 pb-1 pt-4 lg:border-0 lg:pt-3">
          <div className="lg:hidden">{strip}</div>
          <div className="flex min-h-14 items-center">
            <h2 className="min-w-0 flex-1 truncate font-heading text-xl font-bold tracking-tight lg:text-[17px]">
              <span className="lg:hidden">{kept.length ? `Pages ${ranges}` : "No pages kept"}</span>
              <span className="max-lg:hidden">Pages</span>
            </h2>
            <Button kind="quiet" className="px-3" onClick={() => setKeep(() => true)}>All</Button>
            <Button kind="quiet" className="px-3" onClick={() => setKeep(() => false)}>None</Button>
          </div>
        </div>
        {errors.length > 0 && <div className="p-4 lg:hidden"><Notice messages={errors} onClose={() => setErrors([])} /></div>}
        <div className="min-h-0 flex-1 overflow-y-auto bg-canvas p-4 lg:bg-surface lg:pt-1">
          <PageGrid
            label="Pages to keep" className="grid-cols-3 gap-x-3 gap-y-3 sm:grid-cols-5 lg:grid-cols-2"
            pages={pages.map((page) => ({
              id: page.id,
              preview: previews[page.id],
              selected: page.keep,
              faint: !page.keep,
              current: page.id === current.id,
              label: `Page ${page.index + 1} ${page.keep ? "Keep" : "Leave out"}`,
              caption: <>{page.index + 1}{" "}<span className="font-normal text-muted">{page.keep ? "Keep" : "Leave out"}</span></>,
            }))}
            onToggle={toggle}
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

      <section aria-label={`Page ${number}`} className="relative hidden min-w-0 flex-1 flex-col bg-canvas lg:flex">
        <CanvasBar>
          <IconButton label="Previous page" icon={ChevronLeft} disabled={position === 0} onClick={() => setCurrentId(pages[position - 1].id)} />
          <span role="status" className="min-w-24 text-center font-semibold">Page {number} of {pages.length}</span>
          <IconButton label="Next page" icon={ChevronRight} disabled={position === pages.length - 1} onClick={() => setCurrentId(pages[position + 1].id)} />
          <span className="flex-1" />
          <HistoryButtons history={history} />
          <Zoom value={zoom} fit={fitScale / FULL_SIZE} onChange={setZoom} />
        </CanvasBar>
        {errors.length > 0 && <div className="px-6 pb-3"><Notice messages={errors} onClose={() => setErrors([])} /></div>}
        <div ref={stageRef} tabIndex={0} role="region" aria-label="Page preview" className="min-h-0 flex-1 overflow-auto -outline-offset-4!">
          <div className="flex min-h-full w-max min-w-full items-start justify-center px-8 pb-24 pt-3">
            <PageView
              key={current.id} pdf={source.pdf} pageNumber={number} preview={preview}
              scale={zoom === null ? fitScale : zoom * FULL_SIZE} label={`Page ${number}`}
            />
          </div>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-5 flex justify-center">
          <Button
            kind={current.keep ? "secondary" : "primary"} icon={current.keep ? Minus : Check}
            onClick={() => toggle(current.id, false)} className="pointer-events-auto min-h-12 shadow-float"
          >
            {current.keep ? "Leave this page out" : "Keep this page"}
          </Button>
        </div>
      </section>
    </WorkArea>
  );
}
