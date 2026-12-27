"use client";

import { ArrowLeft, ArrowRight, Combine, FilePlus2, LoaderCircle, Trash2, X } from "lucide-react";
import { useState } from "react";
import { useDropzone } from "react-dropzone";
import Button, { IconButton } from "../components/ui/Button";
import FileNameField from "../components/ui/FileNameField";
import Notice from "../components/ui/Notice";
import FinishedView from "../components/workspace/FinishedView";
import PageGrid from "../components/workspace/PageGrid";
import UploadArea, { PDF_ONLY } from "../components/workspace/UploadArea";
import {
  ActionBar, CanvasBar, FloatingTools, HistoryButtons, PanelTitle, WorkArea, Workspace, mainAction, secondAction,
} from "../components/workspace/Workspace";
import { loadForSaving } from "../lib/browser";
import { count, fileLetter, fileOrder, formatSize, moveFile, moveItems, pdfFileName, stepItems, type Step } from "../lib/pageOrder";
import { combinePages } from "../lib/pdf/pages.ts";
import { useHandedFiles } from "../lib/handedFiles";
import { findTool } from "../lib/tools";
import { useHistory } from "../lib/useHistory";
import { pageId, usePdfSources, type PdfSource } from "../lib/usePdfSources";
import { useSavedFile } from "../lib/useSavedFile";
import { useSelection } from "../lib/useSelection";
import FileList from "./FileList";
import FileTag, { fileColor } from "./FileTag";

const TOOL = findTool("/merge");
const toolButton = "px-3 max-sm:[&>svg]:hidden";

/** A page of the new file, and which page of which chosen file it is. */
type MergePage = { id: string; fileId: string; index: number };

const pagesOf = (source: PdfSource): MergePage[] =>
  Array.from({ length: source.pageCount }, (_, index) => ({ id: pageId(source.id, index), fileId: source.id, index }));

export default function MergePage() {
  const { sources, previews, opening, errors, setErrors, add, reset } = usePdfSources();
  const history = useHistory<MergePage[]>([]);
  const pages = history.value;
  const { selected, toggle, select } = useSelection(pages.map((page) => page.id));
  const saved = useSavedFile(setErrors);
  const [name, setName] = useState("merged-document");
  const [progress, setProgress] = useState(0);
  // Small screens show either the files or the pages.
  const [tab, setTab] = useState<"files" | "pages">("files");

  // Undoing everything still leaves files to work with, so this is only true at the very start.
  const starting = pages.length === 0 && !history.canUndo;

  const addFiles = async (files: File[], notPdfs: File[], fromStart = starting) => {
    if (fromStart) reset();
    const added = await add(files, notPdfs);
    const newPages = added.flatMap(pagesOf);
    if (newPages.length === 0) return;
    // The first files are the starting point, so there is nothing to undo yet.
    if (fromStart) history.reset(newPages);
    else history.change((prev) => [...prev, ...newPages]);
  };

  const { getRootProps, getInputProps, open: chooseFiles, isDragActive } = useDropzone({
    accept: PDF_ONLY, noClick: true, noKeyboard: true, disabled: opening !== null || saved.saving,
    onDrop: (accepted, rejected) => void addFiles(accepted, rejected.map(({ file }) => file)),
  });

  const startOver = () => {
    reset();
    history.reset([]);
    select([]);
    saved.clear();
    setName("merged-document");
    setTab("files");
  };

  useHandedFiles((files) => {
    startOver();
    void addFiles(files, [], true);
  });

  if (starting) {
    return (
      <Workspace tool={TOOL}>
        <UploadArea
          title="Drop PDFs to combine" description="Choose two or more files. You can change the order next."
          multiple opening={opening} errors={errors} onFiles={addFiles} onCancel={startOver}
        />
      </Workspace>
    );
  }

  const fileName = pdfFileName(name, "merged-document");
  if (saved.finished) {
    return (
      <Workspace tool={TOOL}>
        <FinishedView
          tool={TOOL} {...saved.finished} fileName={fileName} contents={count(pages.length, "page")}
          pages={pages.slice(0, 3).map((page) => ({ preview: previews[page.id] }))}
          onBack={saved.clear} onNewFile={startOver}
        />
      </Workspace>
    );
  }

  const numberOf = (fileId: string) => sources.findIndex((source) => source.id === fileId);
  const files = fileOrder(pages).map((id) => {
    const number = numberOf(id);
    const { file, pageCount } = sources[number];
    const used = pages.filter((page) => page.fileId === id).length;
    return {
      id, number, used, name: file.name,
      cover: previews[pageId(id, 0)],
      detail: `${used === pageCount ? count(used, "page") : `${used} of ${count(pageCount, "page")}`}, ${formatSize(file.size)}`,
    };
  });
  const ready = files.length > 1;
  const allSelected = selected.length === pages.length && pages.length > 0;

  const remove = (gone: (page: MergePage) => boolean) => history.change((prev) => prev.filter((page) => !gone(page)));
  const step = (ids: string[], where: Step) => history.change((prev) => stepItems(prev, ids, where));

  const merge = () => saved.save(() => {
    setProgress(0);
    const used = files.map((file) => sources[file.number]);
    return combinePages(
      used.map((source) => () => loadForSaving(source.file)),
      pages.map((page) => ({ file: used.findIndex((source) => source.id === page.fileId), index: page.index })),
      (done) => setProgress(Math.round((done / used.length) * 100)),
    );
  });

  const settings = (
    <>
      <PanelTitle>New file</PanelTitle>
      <FileNameField value={name} onChange={setName} />
      {files.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold">What goes in</h3>
          <div aria-hidden className="my-3 flex h-3.5 gap-[3px]">
            {files.map((file) => <span key={file.id} className="rounded" style={{ flex: file.used, background: fileColor(file.number) }} />)}
          </div>
          <ul className="text-sm">
            {files.map((file) => (
              <li key={file.id} className="flex items-center gap-2.5 py-1">
                <FileTag number={file.number} />
                <span className="min-w-0 flex-1 truncate">{file.name}</span>
                <span className="text-muted">{count(file.used, "page")}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="border-t border-line pt-5 text-sm text-muted max-lg:hidden">
        <h3 className="mb-1.5 font-heading text-[17px] font-bold text-ink">Working by keyboard</h3>
        <p>Arrow keys go from page to page.</p>
        <p>Space selects a page.</p>
        <p>Alt and an arrow key moves it.</p>
      </div>
      <Button onClick={startOver} className="self-start lg:hidden">Start over</Button>
    </>
  );

  return (
    <WorkArea
      tool={TOOL} history={history} settings={settings} saving={saved.saving}
      actions={(
        <ActionBar
          name={fileName}
          detail={saved.saving ? `${progress}% done` : ready ? `${count(files.length, "file")}, ${count(pages.length, "page")}` : "Add at least two files"}
        >
          <Button kind="bar-quiet" onClick={startOver} disabled={saved.saving} className={secondAction}>Start over</Button>
          <Button kind="bar" icon={saved.saving ? undefined : Combine} onClick={merge} disabled={!ready || saved.saving || opening !== null} className={mainAction}>
            {saved.saving ? <><LoaderCircle aria-hidden className="size-5 animate-spin" />Merging</> : `Merge ${count(pages.length, "page")}`}
          </Button>
        </ActionBar>
      )}
    >
      <div {...getRootProps()} className="relative flex min-w-0 flex-1 flex-col lg:flex-row">
        <input {...getInputProps({ "aria-label": "Add PDF files" })} />

        <div role="group" aria-label="View" className="m-4 mb-0 flex flex-none rounded-xl border border-line bg-canvas p-1 lg:hidden">
          {(["files", "pages"] as const).map((value) => (
            <button
              key={value} type="button" aria-pressed={tab === value} onClick={() => setTab(value)}
              className="min-h-11 flex-1 rounded-lg font-semibold aria-pressed:bg-surface aria-pressed:shadow-card"
            >
              {value === "files" ? "Files" : "Pages"}
            </button>
          ))}
        </div>

        <section
          aria-label="Files"
          className={`min-h-0 flex-col gap-3.5 overflow-y-auto p-4 max-lg:flex-1 lg:flex lg:w-[332px] lg:flex-none lg:border-r lg:border-line lg:bg-surface lg:py-5 ${tab === "files" ? "flex" : "hidden"}`}
        >
          <div className="max-lg:hidden"><PanelTitle>Files, in order</PanelTitle></div>
          <Notice messages={errors} onClose={() => setErrors([])} />
          <FileList
            files={files}
            onMove={(id, overId) => history.change((prev) => moveFile(prev, id, overId))}
            onSelectPages={(id) => { select(pages.filter((page) => page.fileId === id).map((page) => page.id)); setTab("pages"); }}
            onRemove={(id) => remove((page) => page.fileId === id)}
          />
          <button
            type="button" onClick={chooseFiles} disabled={opening !== null}
            className="flex min-h-[88px] flex-none items-center justify-center gap-2.5 rounded-xl border-2 border-dashed border-control bg-page px-3 font-semibold hover:bg-tint"
          >
            {opening
              ? <><LoaderCircle aria-hidden className="size-5 flex-none animate-spin text-brand" /><span role="status" className="truncate">Opening {opening}</span></>
              : <><FilePlus2 aria-hidden className="size-5 text-brand" /><span>Add files<span className="max-lg:hidden">, or drop them here</span></span></>}
          </button>
          <p className="mt-auto text-sm text-muted">Drag a file to move all of its pages together. Drag pages to mix files.</p>
        </section>

        <section
          aria-label="Pages"
          className={`relative min-h-0 min-w-0 flex-1 flex-col bg-canvas max-lg:mt-4 lg:flex ${tab === "pages" ? "flex" : "hidden"}`}
        >
          <CanvasBar>
            <PanelTitle>{selected.length ? `${count(selected.length, "page")} selected` : "Pages in the new file"}</PanelTitle>
            <span className="flex-1" />
            {pages.length > 0 && (
              <Button kind="quiet" className="px-3" onClick={() => select(allSelected ? [] : pages.map((page) => page.id))}>
                {allSelected ? "Select none" : "Select all"}
              </Button>
            )}
            <HistoryButtons history={history} className="max-lg:hidden" />
          </CanvasBar>
          {errors.length > 0 && <div className="px-4 pb-3 lg:hidden"><Notice messages={errors} onClose={() => setErrors([])} /></div>}
          <div className={`min-h-0 flex-1 overflow-y-auto px-4 pt-2 lg:px-7 ${selected.length ? "pb-28" : "pb-8"}`}>
            {pages.length === 0 && <p className="pt-16 text-center text-muted">No pages left. Add files, or undo your last change.</p>}
            <PageGrid
              label="Pages in the new file"
              className="grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-x-4 gap-y-4 lg:grid-cols-[repeat(auto-fill,minmax(128px,1fr))] lg:gap-x-6"
              pages={pages.map((page, index) => {
                const number = numberOf(page.fileId);
                return {
                  id: page.id,
                  preview: previews[page.id],
                  selected: selected.includes(page.id),
                  label: `${fileLetter(number)}${page.index + 1}, ${sources[number].file.name}, place ${index + 1}`,
                  caption: <><FileTag number={number} />{page.index + 1}</>,
                };
              })}
              onToggle={toggle}
              move={{
                group: (id) => (selected.includes(id) ? selected : [id]),
                onDrop: (id, overId) => history.change((prev) => moveItems(prev, selected.includes(id) ? selected : [id], id, overId)),
                onStep: (id, where) => step(selected.includes(id) ? selected : [id], where),
              }}
            />
          </div>
          {selected.length > 0 && (
            <div className="pointer-events-none absolute inset-x-3 bottom-4 flex justify-center">
              <FloatingTools label="Selected pages">
                <Button kind="quiet" icon={ArrowLeft} className={toolButton} onClick={() => step(selected, "earlier")}>Earlier</Button>
                <Button kind="quiet" icon={ArrowRight} className={toolButton} onClick={() => step(selected, "later")}>Later</Button>
                <Button kind="quiet" icon={Trash2} className={toolButton} onClick={() => remove((page) => selected.includes(page.id))}>Remove</Button>
                <IconButton label="Clear selection" icon={X} onClick={() => select([])} />
              </FloatingTools>
            </div>
          )}
        </section>

        {isDragActive && (
          <div className="absolute inset-3 z-30 grid place-items-center rounded-2xl border-2 border-brand bg-tint font-heading text-3xl font-bold">
            Let go to add these files
          </div>
        )}
      </div>
    </WorkArea>
  );
}
