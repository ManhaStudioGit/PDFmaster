"use client";

import { ArrowLeft, ArrowRight, Download, Files, LayoutGrid, ListChecks, LoaderCircle, Move, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useDropzone } from "react-dropzone";
import Button from "../components/ui/Button";
import { Switch } from "../components/ui/Controls";
import FileNameField from "../components/ui/FileNameField";
import Notice from "../components/ui/Notice";
import FinishedView from "../components/workspace/FinishedView";
import PageGrid from "../components/workspace/PageGrid";
import PageViewer from "../components/workspace/PageViewer";
import ToolStart from "../components/workspace/ToolStart";
import { PDF_ONLY } from "../components/workspace/UploadArea";
import { ActionBar, Fact, PageToolButton, PageTools, PanelTitle, WorkArea, mainAction, secondAction } from "../components/workspace/Workspace";
import { loadForSaving } from "../lib/browser";
import { useHandedFiles } from "../lib/handedFiles";
import { blanksBefore, count, fileOrder, formatSize, moveFile, moveItems, pdfFileName, returnPage, stepItems, withoutExtension, type Step } from "../lib/pageOrder";
import { combinePages } from "../lib/pdf/pages.ts";
import { findTool } from "../lib/tools";
import { useHistory } from "../lib/useHistory";
import { pageId, usePdfSources, type PdfSource } from "../lib/usePdfSources";
import { useSavedFile } from "../lib/useSavedFile";
import { useSelection } from "../lib/useSelection";
import ChoosePages from "./ChoosePages";
import FileList from "./FileList";
import FileTag from "./FileTag";

const TOOL = findTool("/merge");
const STEPS = [
  { title: "Choose files", text: "Pick them, or drop them on the page." },
  { title: "Put them in order", text: "Move files or single pages. Leave pages out." },
  { title: "Save", text: "You get one new PDF. Your files do not change." },
];
const QUESTIONS = [
  { title: "Is my file uploaded?", text: "No. The tool runs in your browser, so the file stays on your device." },
  { title: "Does it keep bookmarks?", text: "Yes. Bookmarks from each file are joined in one list. You can also turn this off." },
  { title: "What about locked files?", text: "Files with a password can't be merged. Remove the password with Unlock PDF first, then choose the new file." },
];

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
  const [sorting, setSorting] = useState(false);
  const [keepBookmarks, setKeepBookmarks] = useState(true);
  const [newSheets, setNewSheets] = useState(false);
  const [choosingFor, setChoosingFor] = useState<string | null>(null);
  const [viewed, setViewed] = useState<string | null>(null);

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
    setSorting(false);
    setChoosingFor(null);
    setViewed(null);
  };

  useHandedFiles((files) => {
    startOver();
    void addFiles(files, [], true);
  });

  if (starting) {
    return (
      <ToolStart
        tool={TOOL} intro="Put several PDFs into one, in the order you want." steps={STEPS} questions={QUESTIONS}
        next={["/split", "/compress", "/page-numbers", "/protect-pdf"]}
        upload={{
          title: "Drop your PDFs here", description: "Choose two or more files. You can change the order next.",
          multiple: true, opening, errors, onFiles: addFiles, onCancel: startOver,
        }}
      />
    );
  }

  const fileName = pdfFileName(name, "merged-document");
  const blanks = newSheets ? blanksBefore(pages.map((page) => page.fileId)).filter(Boolean).length : 0;
  if (saved.finished) {
    return (
      <FinishedView
        tool={TOOL} {...saved.finished} fileName={fileName} contents={count(pages.length + blanks, "page")}
        pages={pages.slice(0, 1).map((page) => ({ preview: previews[page.id] }))}
        onBack={saved.clear} onNewFile={startOver}
      />
    );
  }

  const sourceOf = (fileId: string) => sources.find((source) => source.id === fileId)!;
  const order = fileOrder(pages);
  const numberOf = (fileId: string) => order.indexOf(fileId) + 1;
  const files = order.map((id) => {
    const { file, pageCount } = sourceOf(id);
    const used = pages.filter((page) => page.fileId === id);
    return {
      id, name: withoutExtension(file.name), size: (file.size * used.length) / pageCount,
      pages: used.map((page) => ({ id: page.id, preview: previews[page.id] })),
      detail: `${used.length === pageCount ? count(pageCount, "page") : `${used.length} of ${count(pageCount, "page")}`}, ${formatSize(file.size)}`,
    };
  });
  const ready = files.length > 1;
  const size = `About ${formatSize(files.reduce((sum, file) => sum + file.size, 0))}`;
  const allSelected = selected.length === pages.length;

  const remove = (gone: (page: MergePage) => boolean) => history.change((prev) => prev.filter((page) => !gone(page)));
  const step = (ids: string[], where: Step) => history.change((prev) => stepItems(prev, ids, where));

  const choosing = sources.find((source) => source.id === choosingFor);
  const choosePages = (chosen: number[]) => {
    if (!choosing) return;
    const wanted = new Set(chosen);
    history.change((prev) => {
      const there = new Set(prev.map((page) => page.id));
      const kept = prev.filter((page) => page.fileId !== choosing.id || wanted.has(page.index));
      const back = pagesOf(choosing).filter((page) => wanted.has(page.index) && !there.has(page.id));
      return kept.length === prev.length && back.length === 0 ? prev : back.reduce(returnPage, kept);
    });
  };

  const merge = () => saved.save(() => {
    setProgress(0);
    const used = order.map(sourceOf);
    return combinePages(
      used.map((source) => () => loadForSaving(source.file)),
      pages.map((page) => ({ file: order.indexOf(page.fileId), index: page.index })),
      { bookmarks: keepBookmarks, newSheets, onProgress: (done) => setProgress(Math.round((done / used.length) * 100)) },
    );
  });

  const switchView = () => {
    select([]);
    setSorting(!sorting);
  };
  const viewButton = sorting ? { icon: Files, children: "Back to files" } : { icon: LayoutGrid, children: "Sort single pages" };

  const settings = (
    <>
      <div>
        <PanelTitle>Your new PDF</PanelTitle>
        <div className="mt-3"><FileNameField value={name} onChange={setName} /></div>
        <dl className="mt-3">
          <Fact label="Files">{files.length}</Fact>
          <Fact label="Pages">{blanks ? `${pages.length}, and ${count(blanks, "blank page")}` : pages.length}</Fact>
          <Fact label="Size">{size}</Fact>
        </dl>
      </div>
      <div className="flex flex-col gap-4">
        <Switch label="Keep bookmarks" checked={keepBookmarks} onChange={setKeepBookmarks} />
        <Switch label="Start each file on a new sheet" hint="Adds a blank page for printing" checked={newSheets} onChange={setNewSheets} />
      </div>
      {sorting && (
        <div>
          <PanelTitle>Files</PanelTitle>
          <ul className="mt-2">
            {files.map((file, index) => (
              <li key={file.id} className="flex items-center gap-2.5 py-1">
                <FileTag number={index + 1} />
                <span className="min-w-0 flex-1 truncate" title={file.name}>{file.name}</span>
                <span className="text-sm text-muted">{count(file.pages.length, "page")}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="flex gap-2.5 text-sm text-muted">
        <Move aria-hidden className="size-[18px] flex-none text-accent" />
        {sorting ? "Drag a page to move it, or use the arrow keys with Alt." : "Drag a file to move it, or use the arrow keys."}
      </p>
      <Button onClick={startOver} className="self-start">Start over</Button>
    </>
  );

  return (
    <WorkArea
      tool={TOOL} history={history} settings={settings} saving={saved.saving} settingsBelow={!sorting}
      actions={(
        <ActionBar
          name={`${count(pages.length, "page")} from ${count(files.length, "file")}`}
          detail={saved.saving ? `${progress}% done` : !ready ? "Add at least two files" : (
            <><span className="max-md:hidden">Your original files do not change</span><span className="md:hidden">{size}</span></>
          )}
        >
          <Button kind="bar-quiet" {...viewButton} onClick={switchView} disabled={saved.saving} className={secondAction} />
          <Button kind="bar" icon={saved.saving ? undefined : Download} onClick={merge} disabled={!ready || saved.saving || opening !== null} className={mainAction}>
            {saved.saving ? <><LoaderCircle aria-hidden className="size-5 animate-spin" />Merging</> : "Merge and save"}
          </Button>
        </ActionBar>
      )}
    >
      <section
        {...getRootProps({ role: "region" })} aria-label={sorting ? "Pages" : "Files"}
        className={`relative flex min-w-0 flex-1 flex-col bg-canvas ${sorting ? "" : "max-md:flex-none"}`}
      >
        <input {...getInputProps({ "aria-label": "Add PDF files" })} />
        {errors.length > 0 && <div className="flex-none px-4 pt-4 lg:px-7"><Notice messages={errors} onClose={() => setErrors([])} /></div>}
        {sorting ? (
          <>
            <PageTools label="Selected pages" title={selected.length ? `${selected.length} selected` : "Select pages"}>
              <PageToolButton icon={ArrowLeft} label="Earlier" disabled={!selected.length} onClick={() => step(selected, "earlier")} />
              <PageToolButton icon={ArrowRight} label="Later" disabled={!selected.length} onClick={() => step(selected, "later")} />
              <PageToolButton icon={Trash2} label="Remove" disabled={!selected.length} onClick={() => remove((page) => selected.includes(page.id))} />
              <PageToolButton icon={ListChecks} label={allSelected ? "Select none" : "Select all"} disabled={!pages.length} onClick={() => select(allSelected ? [] : pages.map((page) => page.id))} />
            </PageTools>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-8 pt-3 lg:px-7">
              <Button {...viewButton} onClick={switchView} className="mb-4 w-full md:hidden" />
              {pages.length === 0 && <p className="pt-16 text-center text-muted">No pages left. Go back to add files, or undo your last change.</p>}
              <PageGrid
                label="Pages in the new PDF"
                className="grid-cols-2 gap-[18px] md:grid-cols-3 lg:grid-cols-[repeat(auto-fill,minmax(160px,1fr))] lg:gap-6"
                pages={pages.map((page, index) => ({
                  id: page.id,
                  preview: previews[page.id],
                  selected: selected.includes(page.id),
                  label: `File ${numberOf(page.fileId)}, Page ${page.index + 1}, ${sourceOf(page.fileId).file.name}, place ${index + 1}`,
                  caption: <><FileTag number={numberOf(page.fileId)} />{" "}<span className="mr-auto">Page {page.index + 1}</span></>,
                }))}
                onToggle={toggle} onLook={setViewed}
                move={{
                  group: (id) => (selected.includes(id) ? selected : [id]),
                  onDrop: (id, overId) => history.change((prev) => moveItems(prev, selected.includes(id) ? selected : [id], id, overId)),
                  onStep: (id, where) => step(selected.includes(id) ? selected : [id], where),
                }}
              />
            </div>
          </>
        ) : (
          <div className="min-h-0 flex-1 px-4 py-5 md:overflow-y-auto lg:px-7 lg:py-7">
            <div className="mx-auto flex max-w-[760px] flex-col gap-4">
              {files.length === 0 && <p className="py-8 text-center text-muted">No files left. Add files, or undo your last change.</p>}
              <FileList
                files={files}
                onMove={(id, overId) => history.change((prev) => moveFile(prev, id, overId))}
                onChoosePages={setChoosingFor}
                onRemove={(id) => remove((page) => page.fileId === id)}
              />
              <Button icon={opening ? undefined : Plus} onClick={chooseFiles} disabled={opening !== null} className="min-h-[52px] w-full min-w-0">
                {opening
                  ? <><LoaderCircle aria-hidden className="size-5 flex-none animate-spin text-accent" /><span role="status" className="truncate">Opening {opening}</span></>
                  : "Add files"}
              </Button>
              <Button {...viewButton} onClick={switchView} className="min-h-[52px] w-full md:hidden" />
            </div>
          </div>
        )}
        {isDragActive && (
          <div className="absolute inset-3 z-30 grid place-items-center rounded-2xl border-2 border-dashed border-brand bg-tint font-display text-3xl font-semibold">
            Let go to add these files
          </div>
        )}
      </section>

      <ChoosePages
        source={choosing} previews={previews} onClose={() => setChoosingFor(null)} onChange={choosePages}
        chosen={pages.filter((page) => page.fileId === choosingFor).map((page) => page.index).sort((a, b) => a - b)}
      />
      <PageViewer
        pages={pages.map((page) => ({ id: page.id, pdf: sourceOf(page.fileId).pdf, pageNumber: page.index + 1, preview: previews[page.id] }))}
        viewedId={viewed} onView={setViewed}
      />
    </WorkArea>
  );
}
