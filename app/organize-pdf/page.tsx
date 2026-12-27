"use client";

import { ArrowLeft, ArrowRight, Copy, FileOutput, FilePlus2, ListChecks, LoaderCircle, Move, Plus, RotateCw, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { useDropzone } from "react-dropzone";
import Button from "../components/ui/Button";
import FileNameField from "../components/ui/FileNameField";
import Notice from "../components/ui/Notice";
import PageNumbersField from "../components/ui/PageNumbersField";
import FinishedView from "../components/workspace/FinishedView";
import { PagePicture } from "../components/workspace/PageFrame";
import PageGrid from "../components/workspace/PageGrid";
import PageViewer from "../components/workspace/PageViewer";
import ToolStart from "../components/workspace/ToolStart";
import { PDF_ONLY } from "../components/workspace/UploadArea";
import { ActionBar, Fact, PageToolButton, PageTools, PanelTitle, SaveButton, Tip, WorkArea, secondAction } from "../components/workspace/Workspace";
import { loadForSaving } from "../lib/browser";
import { useHandedFiles } from "../lib/handedFiles";
import { copyItems, count, moveItems, pdfFileName, stepItems, withoutExtension, type Step } from "../lib/pageOrder";
import { combinePages } from "../lib/pdf/pages.ts";
import type { PagePreview } from "../lib/pdfjs";
import { findTool } from "../lib/tools";
import { useHistory } from "../lib/useHistory";
import { pageId, usePdfSources, type PdfSource } from "../lib/usePdfSources";
import { useSavedFile } from "../lib/useSavedFile";
import { useSelection } from "../lib/useSelection";

const TOOL = findTool("/organize-pdf");
const STEPS = [
  { title: "Choose files", text: "Open one PDF, or several to mix their pages." },
  { title: "Arrange the pages", text: "Drag, turn, copy or remove them. Undo works for every step." },
  { title: "Save", text: "Save everything, or only the pages you selected." },
];
const QUESTIONS = [
  { title: "Is my file uploaded?", text: "No. The tool runs in your browser, so the file stays on your device." },
  { title: "Do pages lose quality?", text: "No. They are copied as they are, with their text and pictures." },
  { title: "Can I add an empty page?", text: "Yes. It goes after the selected page, or at the end, and has the size of the page before it." },
];
const A4 = { width: 595.28, height: 841.89 };
/** An empty sheet of paper, one white pixel. */
const PAPER = "data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACwAAAAAAQABAAACAkQBADs=";

/** `from` is the page of a file, or an empty page when `blank` is set. A copy has its own id. */
type ArrangedPage = { id: string; turn: number } & ({ from: string; fileId: string; index: number; blank?: undefined } | { blank: PagePreview });

const pagesOf = (source: PdfSource): ArrangedPage[] => Array.from({ length: source.pageCount }, (_, index) => {
  const id = pageId(source.id, index);
  return { id, from: id, fileId: source.id, index, turn: 0 };
});

export default function OrganizePage() {
  const { sources, previews, opening, errors, setErrors, add, reset } = usePdfSources();
  const history = useHistory<ArrangedPage[]>([]);
  const pages = history.value;
  const { selected, toggle, select } = useSelection(pages.map((page) => page.id));
  const saved = useSavedFile(setErrors);
  const [name, setName] = useState("");
  const [viewed, setViewed] = useState<string | null>(null);
  /** The pages in the saved file. */
  const [savedPages, setSavedPages] = useState<ArrangedPage[]>([]);
  const nextId = useRef(0);
  const newId = () => `extra${nextId.current++}`;
  const starting = pages.length === 0 && !history.canUndo;

  const addFiles = async (files: File[], notPdfs: File[], fromStart = starting) => {
    if (fromStart) reset();
    const added = await add(files, notPdfs);
    const newPages = added.flatMap(pagesOf);
    if (newPages.length === 0) return;
    if (fromStart) {
      history.reset(newPages);
      setName(`${withoutExtension(added[0].file.name)}-organized`);
    } else history.change((prev) => [...prev, ...newPages]);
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
    setViewed(null);
  };

  useHandedFiles((files) => {
    startOver();
    void addFiles(files, [], true);
  });

  if (starting) {
    return (
      <ToolStart
        tool={TOOL} intro="Move, turn, copy and remove pages, from one file or several." steps={STEPS} questions={QUESTIONS}
        next={["/merge", "/page-numbers", "/crop-pdf", "/compress"]}
        upload={{
          title: "Drop your PDFs here", description: "Choose one or more files. You arrange the pages next.",
          multiple: true, opening, errors, onFiles: addFiles, onCancel: startOver,
        }}
      />
    );
  }

  const previewOf = (page: ArrangedPage) => page.blank ?? previews[page.from];
  const fileName = pdfFileName(name, "organized-document");
  if (saved.finished) {
    return (
      <FinishedView
        tool={TOOL} {...saved.finished} fileName={fileName} contents={count(savedPages.length, "page")}
        pages={savedPages.slice(0, 1).map((page) => ({ preview: previewOf(page), rotation: page.turn }))}
        onBack={saved.clear} onNewFile={startOver}
      />
    );
  }

  const usedFiles = sources.filter((source) => pages.some((page) => !page.blank && page.fileId === source.id));
  const turned = pages.filter((page) => page.turn).length;
  const allSelected = pages.length > 0 && selected.length === pages.length;
  const chosen = pages.filter((page) => selected.includes(page.id));
  const step = (ids: string[], where: Step) => history.change((prev) => stepItems(prev, ids, where));
  const groupOf = (id: string) => (selected.includes(id) ? selected : [id]);
  const turn = (ids: string[]) => history.change((prev) => prev.map((page) => (ids.includes(page.id) ? { ...page, turn: (page.turn + 90) % 360 } : page)));
  const selectWhere = (rule: (index: number) => boolean) => select(pages.filter((_, index) => rule(index)).map((page) => page.id));

  const addBlank = () => {
    const id = newId();
    const last = pages.findLastIndex((page) => selected.includes(page.id));
    const place = last < 0 ? pages.length : last + 1;
    const before = place > 0 ? previewOf(pages[place - 1]) : undefined;
    const { width, height } = before ?? A4;
    history.change((prev) => [...prev.slice(0, place), { id, turn: 0, blank: { width, height, url: PAPER } }, ...prev.slice(place)]);
  };

  const save = (wanted: ArrangedPage[]) => saved.save(() => {
    setSavedPages(wanted);
    const files = sources.filter((source) => wanted.some((page) => !page.blank && page.fileId === source.id));
    const place = new Map(files.map((source, index) => [source.id, index]));
    return combinePages(
      files.map((source) => () => loadForSaving(source.file)),
      wanted.map((page) => (page.blank
        ? { blank: { width: page.blank.width, height: page.blank.height } }
        : { file: place.get(page.fileId)!, index: page.index, turn: page.turn })),
      { bookmarks: true },
    );
  });

  const addButton = (
    <Button icon={opening ? undefined : Plus} onClick={chooseFiles} disabled={opening !== null} className="w-full min-w-0">
      {opening
        ? <><LoaderCircle aria-hidden className="size-5 flex-none animate-spin text-accent" /><span role="status" className="truncate">Opening {opening}</span></>
        : "Add a file"}
    </Button>
  );
  const settings = (
    <>
      <div className="xl:hidden">{addButton}</div>
      <div>
        <PanelTitle>Select pages</PanelTitle>
        <div className="mt-3">
          <PageNumbersField
            label="Places in the new file" value={pages.flatMap((page, index) => (selected.includes(page.id) ? [index + 1] : []))} last={pages.length}
            onChange={(numbers) => selectWhere((index) => numbers.includes(index + 1))}
          />
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <Button onClick={() => selectWhere((index) => index % 2 === 0)}>Odd pages</Button>
          <Button onClick={() => selectWhere((index) => index % 2 === 1)}>Even pages</Button>
        </div>
      </div>
      <Button icon={FilePlus2} onClick={addBlank}>Add an empty page</Button>
      <div>
        <PanelTitle>Your new PDF</PanelTitle>
        <div className="mt-3"><FileNameField value={name} onChange={setName} /></div>
        <dl className="mt-3">
          <Fact label="Pages">{pages.length}</Fact>
          <Fact label="From">{count(usedFiles.length, "file")}</Fact>
          <Fact label="Turned">{count(turned, "page")}</Fact>
        </dl>
      </div>
      <Tip icon={Move}>Drag a page to move it, or use the arrow keys with Alt.</Tip>
      <Button icon={FileOutput} disabled={chosen.length === 0} onClick={() => save(chosen)} className="md:hidden">Save selected pages only</Button>
      <Button onClick={startOver} className="self-start md:hidden">Start over</Button>
    </>
  );

  return (
    <WorkArea
      tool={TOOL} history={history} settings={settings} saving={saved.saving}
      actions={(
        <ActionBar
          name={`${count(pages.length, "page")} from ${count(usedFiles.length, "file")}`}
          detail={pages.length === 0 ? "Add at least one page" : <span className="max-md:hidden">Your original files do not change</span>}
        >
          <Button kind="bar-quiet" onClick={startOver} disabled={saved.saving} className={secondAction}>Start over</Button>
          <Button kind="bar-quiet" icon={FileOutput} disabled={chosen.length === 0 || saved.saving} onClick={() => save(chosen)} className="max-lg:hidden">Save selected only</Button>
          <SaveButton saving={saved.saving} progress={null} disabled={pages.length === 0 || opening !== null} onClick={() => save(pages)}>Save PDF</SaveButton>
        </ActionBar>
      )}
    >
      <aside aria-label="Files" className="hidden w-[264px] flex-none flex-col gap-3 overflow-y-auto border-r border-line bg-surface p-5 xl:flex">
        <PanelTitle>Files</PanelTitle>
        <ul className="flex flex-col gap-2.5">
          {usedFiles.map((source) => (
            <li key={source.id} className="flex items-center gap-3 rounded-xl bg-canvas p-2.5">
              <span className="w-11 flex-none shadow-card"><PagePicture preview={previews[pageId(source.id, 0)]} /></span>
              <span className="min-w-0">
                <span className="line-clamp-2 font-semibold leading-tight [overflow-wrap:anywhere]">{withoutExtension(source.file.name)}</span>
                <span className="mt-0.5 block text-sm text-muted">{count(source.pageCount, "page")}</span>
              </span>
            </li>
          ))}
        </ul>
        {addButton}
      </aside>
      <section {...getRootProps({ role: "region" })} aria-label="Pages" className="relative flex min-w-0 flex-1 flex-col bg-canvas">
        <input {...getInputProps({ "aria-label": "Add PDF files" })} />
        {errors.length > 0 && <div className="flex-none px-4 pt-4 lg:px-7"><Notice messages={errors} onClose={() => setErrors([])} /></div>}
        <PageTools label="Selected pages" title={selected.length ? `${selected.length} selected` : "Select pages"}>
          <PageToolButton crowded icon={ArrowLeft} label="Earlier" disabled={!selected.length} onClick={() => step(selected, "earlier")} className="max-md:hidden" />
          <PageToolButton crowded icon={ArrowRight} label="Later" disabled={!selected.length} onClick={() => step(selected, "later")} className="max-md:hidden" />
          <PageToolButton crowded icon={RotateCw} label="Turn right" disabled={!selected.length} onClick={() => turn(selected)} />
          <PageToolButton crowded icon={Copy} label="Copy" disabled={!selected.length} onClick={() => history.change((prev) => copyItems(prev, selected, (page) => ({ ...page, id: newId() })))} />
          <PageToolButton crowded icon={Trash2} label="Remove" disabled={!selected.length} onClick={() => history.change((prev) => prev.filter((page) => !selected.includes(page.id)))} />
          <PageToolButton crowded icon={ListChecks} label={allSelected ? "Select none" : "Select all"} disabled={pages.length === 0} onClick={() => selectWhere(() => !allSelected)} />
        </PageTools>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-8 pt-3 lg:px-7">
          {pages.length === 0 && <p className="pt-16 text-center text-muted">No pages left. Add a file, or undo your last change.</p>}
          <PageGrid
            label="Pages in the new PDF"
            className="grid-cols-2 gap-[18px] md:grid-cols-3 lg:grid-cols-[repeat(auto-fill,minmax(180px,1fr))] lg:gap-6"
            pages={pages.map((page, index) => ({
              id: page.id, preview: previewOf(page), rotation: page.turn, selected: selected.includes(page.id),
              label: `Page ${index + 1}`, caption: `Page ${index + 1}`,
              status: page.blank ? "Empty" : page.turn ? "Turned" : page.id !== page.from ? "Copy" : undefined,
            }))}
            onToggle={toggle} onLook={setViewed}
            move={{
              group: groupOf,
              onDrop: (id, overId) => history.change((prev) => moveItems(prev, groupOf(id), id, overId)),
              onStep: (id, where) => step(groupOf(id), where),
            }}
          />
        </div>
        {isDragActive && (
          <div className="absolute inset-3 z-30 grid place-items-center rounded-2xl border-2 border-dashed border-brand bg-tint font-display text-3xl font-semibold">
            Let go to add these files
          </div>
        )}
      </section>

      <PageViewer
        // An empty page has nothing to look at.
        pages={pages.flatMap((page) => (page.blank ? [] : [{
          id: page.id, pdf: sources.find((source) => source.id === page.fileId)!.pdf, pageNumber: page.index + 1, preview: previewOf(page), rotation: page.turn,
        }]))}
        viewedId={viewed} onView={setViewed}
      >
        {viewed && <Button icon={RotateCw} onClick={() => turn([viewed])}>Turn right</Button>}
      </PageViewer>
    </WorkArea>
  );
}
