"use client";

import {
  ArrowDown, ArrowUp, Circle, Download, Ellipsis, Eraser, FilePlus2, Image as ImageIcon, LayoutGrid, LoaderCircle,
  MousePointer2, Moon, Pencil, Redo2, Square, Sun, Trash2, Type, Undo2, type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from "react";
import Button, { IconButton } from "../components/ui/Button";
import Dialog from "../components/ui/Dialog";
import FileNameField from "../components/ui/FileNameField";
import Notice from "../components/ui/Notice";
import FinishedView from "../components/workspace/FinishedView";
import LimitDialog from "../components/workspace/LimitDialog";
import PageGrid from "../components/workspace/PageGrid";
import UploadArea from "../components/workspace/UploadArea";
import { ActionBar, PanelTitle, Workspace, mainAction, secondAction } from "../components/workspace/Workspace";
import Zoom, { FULL_SIZE } from "../components/workspace/Zoom";
import { useUsage } from "../components/UsageProvider";
import { PICTURE_FAILED, loadForSaving, measureText, rasterizeText, readPicture } from "../lib/browser";
import { isPdf, isPicture, useHandedFiles } from "../lib/handedFiles";
import { isTyping, useUndoKeys } from "../lib/keyboard";
import { count, moveItems, pdfFileName, stepItems, withoutExtension, type Step } from "../lib/pageOrder";
import { saveEditedPdf, type Annotation } from "../lib/pdf/edit.ts";
import type { Point } from "../lib/pdf/geometry.ts";
import { describeError } from "../lib/pdfErrors";
import { pageSizes } from "../lib/pdfjs";
import { findTool } from "../lib/tools";
import { pageId, usePdfSources, type PdfSource } from "../lib/usePdfSources";
import { useSavedFile } from "../lib/useSavedFile";
import { useSize } from "../lib/useSize";
import { useTheme } from "../lib/useTheme";
import AnnotationLayer from "./AnnotationLayer";
import { ITEM_NAMES, ItemSettings, QuickSettings, ToolSettings } from "./ItemSettings";
import PageCanvas, { type NewAnnotation, type SelectionAction, type Tool, type ToolStyle } from "./PageCanvas";
import { clearPictures } from "./drawing";
import { EMPTY_EDITOR, editorReducer, withAnnotations, type EditorPage } from "./editorState";
import { A4, previewPicturePage } from "./picturePage";

const TOOL = findTool("/edit-pdf");

const TOOLS: { id: Tool; icon: LucideIcon; label: string; hint: string }[] = [
  { id: "select", icon: MousePointer2, label: "Select", hint: "" },
  { id: "text", icon: Type, label: "Text", hint: "Press on the page where the text should start." },
  { id: "image", icon: ImageIcon, label: "Image", hint: "Press on the page where the picture should go." },
  { id: "rectangle", icon: Square, label: "Rectangle", hint: "Drag across the page to draw a rectangle." },
  { id: "circle", icon: Circle, label: "Circle", hint: "Drag across the page to draw a circle." },
  { id: "draw", icon: Pencil, label: "Draw", hint: "Draw on the page. The tool stays on until you choose another." },
  { id: "cover", icon: Eraser, label: "Cover", hint: "Drag across what you want to cover." },
];

async function pagesFrom(source: PdfSource): Promise<EditorPage[]> {
  const sizes = await pageSizes(source.pdf);
  return sizes.map((size, index) => ({
    ...size, id: pageId(source.id, index), source: { kind: "pdf", documentId: source.id, index }, annotations: [],
  }));
}

function CoverWarning() {
  return (
    <p className="rounded-xl bg-warning-tint px-4 py-3.5 text-sm text-warning">
      <strong className="font-semibold">Hiding something private?</strong> Cover only hides it. The text underneath can still be
      copied. Use <Link href="/redact-pdf" className="font-semibold underline">Redact PDF</Link> to remove it for good.
    </p>
  );
}

export default function EditPDF() {
  const { sources, previews, opening, errors, setErrors, add, reset } = usePdfSources();
  const [{ pages, past, future }, dispatch] = useReducer(editorReducer, EMPTY_EDITOR);
  const saved = useSavedFile(setErrors);
  const { enforce, consume, remaining, limit } = useUsage();
  const { theme, toggle: toggleTheme } = useTheme();

  const [tool, setTool] = useState<Tool>("select");
  const [toolStyle, setToolStyle] = useState<ToolStyle>({ drawColor: "#000000", textColor: "#000000", fontSize: 16, strokeWidth: 3 });
  const [selection, setSelection] = useState<{ pageId: string; id: string } | null>(null);
  const [currentId, setCurrentId] = useState("");
  const [name, setName] = useState("");
  const [zoom, setZoom] = useState<number | null>(null);
  const [sheet, setSheet] = useState<"pages" | "options" | null>(null);

  const stage = useRef<HTMLDivElement>(null);
  const [measureStage, stageSize] = useSize<HTMLDivElement>();
  const stageRef = useCallback((element: HTMLDivElement | null) => {
    stage.current = element;
    return measureStage(element);
  }, [measureStage]);
  const imageInput = useRef<HTMLInputElement>(null);
  const pagesInput = useRef<HTMLInputElement>(null);
  const imagePlace = useRef<{ pageId: string; point: Point } | null>(null);

  const history = {
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    undo: () => dispatch({ type: "undo" }),
    redo: () => dispatch({ type: "redo" }),
  };
  const working = pages.length > 0 && !saved.finished && !saved.saving;
  useUndoKeys(history, working);

  // ---------- Opening ----------
  const openFile = async (files: File[], notPdfs: File[]) => {
    reset();
    const [source] = await add(files, notPdfs);
    if (!source) return;
    try {
      const loaded = await pagesFrom(source);
      dispatch({ type: "load", pages: loaded });
      setCurrentId(loaded[0].id);
      setName(`${withoutExtension(source.file.name)}-edited`);
      setZoom(null);
    } catch (error) {
      reset();
      setErrors([describeError(error, "This PDF couldn't be opened. Try another copy of the file.")]);
    }
  };

  const startOver = () => {
    reset();
    dispatch({ type: "load", pages: [] });
    saved.clear();
    setSelection(null);
    setTool("select");
    setSheet(null);
    clearPictures();
  };

  useHandedFiles((files) => {
    startOver();
    void openFile(files, []);
  });

  // ---------- View ----------
  // Without a chosen zoom, every page fills the width, so one wide page doesn't shrink the others.
  const room = stageSize.width - (stageSize.width < 700 ? 24 : 64);
  const fitOf = (page: EditorPage) => Math.max(0.1, Math.min(room / page.width, FULL_SIZE * 1.25));
  const scaleOf = (page: EditorPage) => (zoom === null ? fitOf(page) : zoom * FULL_SIZE);
  const scale = pages.length > 0 && stageSize.width > 0 ? scaleOf(pages[0]) : 0;

  // Keeps the same part of the document in view while zooming.
  const lastScale = useRef(0);
  useLayoutEffect(() => {
    if (stage.current && lastScale.current > 0) stage.current.scrollTop *= scale / lastScale.current;
    lastScale.current = scale;
  }, [scale]);

  const pageElement = (id: string) => stage.current?.querySelector<HTMLElement>(`[data-page="${id}"]`);

  const followScroll = () => {
    const { top, height } = stage.current!.getBoundingClientRect();
    const middle = top + height / 2;
    const inView = pages.find((page) => (pageElement(page.id)?.getBoundingClientRect().bottom ?? 0) > middle) ?? pages[pages.length - 1];
    if (inView && inView.id !== currentId) setCurrentId(inView.id);
  };

  const showPage = (id: string) => {
    setSheet(null);
    setCurrentId(id);
    pageElement(id)?.scrollIntoView({ block: "start" });
  };

  // ---------- Items on the pages ----------
  const select = useCallback((page: string, id: string | null) => {
    setSelection(id ? { pageId: page, id } : null);
    if (id) setCurrentId(page);
  }, []);

  const addItem = useCallback((page: string, values: NewAnnotation) => {
    const { drawColor, textColor, fontSize, strokeWidth } = toolStyle;
    const defaults: Partial<Annotation> = {
      text: { color: textColor, strokeWidth: 0 },
      image: { color: "#000000", strokeWidth: 0 },
      cover: { color: "#ffffff", fillColor: "#ffffff", strokeWidth: 0 },
      rectangle: {}, circle: {}, draw: {},
    }[values.type];
    const item: Annotation = {
      id: crypto.randomUUID(), rotation: 0, color: drawColor, fillColor: "transparent", fontSize, strokeWidth, ...defaults, ...values,
    };
    dispatch({ type: "change", update: withAnnotations(page, (all) => [...all, item]) });
    // Drawing usually takes several lines, so that tool stays on.
    if (item.type === "draw") return;
    setTool("select");
    select(page, item.id);
  }, [toolStyle, select]);

  const replaceItem = useCallback((page: string, item: Annotation) => {
    dispatch({ type: "change", update: withAnnotations(page, (all) => all.map((other) => (other.id === item.id ? item : other))) });
  }, []);

  const pickImage = useCallback((page: string, point: Point) => {
    imagePlace.current = { pageId: page, point };
    imageInput.current?.click();
  }, []);

  const actOnSelection = useCallback((action: SelectionAction) => {
    if (!selection) return;
    const copyId = crypto.randomUUID();
    dispatch({
      type: "change",
      update: withAnnotations(selection.pageId, (all) => {
        const item = all.find((other) => other.id === selection.id);
        if (!item) return all;
        const others = all.filter((other) => other !== item);
        if (action === "delete") return others;
        if (action === "front") return [...others, item];
        return [...all, { ...item, id: copyId, x: item.x + 14, y: item.y + 14 }];
      }),
    });
    if (action === "duplicate") setSelection({ ...selection, id: copyId });
    if (action === "delete") setSelection(null);
    stage.current?.focus({ preventScroll: true });
  }, [selection]);

  // Undo can take the selected item away.
  const selected = pages.find((page) => page.id === selection?.pageId)?.annotations.find((item) => item.id === selection?.id);

  const changeSelected = (updates: Partial<Annotation>, key = Object.keys(updates).join()) => {
    if (!selected || !selection) return;
    const next = { ...selected, ...updates };
    if (next.type === "text") Object.assign(next, measureText(next.text ?? "", next.fontSize));
    dispatch({
      type: "change",
      key: `${next.id}:${key}`,
      update: withAnnotations(selection.pageId, (all) => all.map((item) => (item.id === next.id ? next : item))),
    });
  };

  const handleKeys = (event: React.KeyboardEvent) => {
    if (!selected || isTyping(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
    const distance = event.shiftKey ? 10 : 1;
    const nudge = {
      ArrowLeft: { x: selected.x - distance }, ArrowRight: { x: selected.x + distance },
      ArrowUp: { y: selected.y - distance }, ArrowDown: { y: selected.y + distance },
    }[event.key];
    if (nudge) changeSelected(nudge, "nudge");
    else if (event.key === "Delete" || event.key === "Backspace") actOnSelection("delete");
    else if (event.key === "Escape") setSelection(null);
    else return;
    event.preventDefault();
  };

  // ---------- Pictures and pages ----------
  const placeImage = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0];
    event.target.value = "";
    const place = imagePlace.current;
    if (!picked || !place) return;
    setErrors([]);
    try {
      const { imageData, width, height } = await readPicture(picked);
      const shrink = Math.min(1, 250 / Math.max(width, height));
      addItem(place.pageId, {
        type: "image", imageData, width: width * shrink, height: height * shrink,
        x: place.point.x - (width * shrink) / 2, y: place.point.y - (height * shrink) / 2,
      });
    } catch (error) {
      setErrors([describeError(error, PICTURE_FAILED)]);
    }
  };

  const addPages = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const picked = [...(event.target.files ?? [])];
    event.target.value = "";
    if (picked.length === 0) return;
    const wrong = picked.filter((file) => !isPdf(file) && !isPicture(file));
    const problems = wrong.map((file) => `${file.name} was not added. Choose a PDF, PNG or JPG file.`);
    const added: EditorPage[] = [];
    try {
      for (const source of await add(picked.filter(isPdf))) added.push(...await pagesFrom(source));
    } catch (error) {
      problems.push(describeError(error, "Some pages couldn't be added. Try another copy of the file."));
    }
    for (const file of picked.filter(isPicture)) {
      try {
        const { imageData, ...size } = await readPicture(file);
        const picture = { ...A4, url: await previewPicturePage(imageData, size) };
        added.push({ ...A4, id: crypto.randomUUID(), annotations: [], source: { kind: "image", imageData }, picture });
      } catch (error) {
        problems.push(`${file.name} was not added. ${describeError(error, PICTURE_FAILED)}`);
      }
    }
    if (problems.length > 0) setErrors((prev) => [...prev, ...problems]);
    if (added.length > 0) dispatch({ type: "change", update: (all) => [...all, ...added] });
  };

  const changePages = (update: (all: EditorPage[]) => EditorPage[]) => dispatch({ type: "change", update });
  const stepPage = (id: string, where: Step) => {
    changePages((all) => stepItems(all, [id], where));
    setCurrentId(id);
  };

  // A page that was just moved or added should be easy to find again.
  useEffect(() => {
    document.querySelector(`[data-rail] [data-page-id="${currentId}"]`)?.scrollIntoView({ block: "nearest" });
  }, [currentId]);

  const documents = useMemo(() => new Map(sources.map((source) => [source.id, source])), [sources]);
  const previewOf = (page: EditorPage) => page.picture ?? previews[page.id];

  if (pages.length === 0) {
    return (
      <Workspace tool={TOOL}>
        <UploadArea
          title="Drop a PDF to edit" description="Add text, pictures, shapes and drawings. Add, move or delete pages."
          opening={opening} errors={errors} onFiles={openFile} onCancel={startOver}
        />
      </Workspace>
    );
  }

  const fileName = pdfFileName(name, "edited-document");
  const hasCover = pages.some((page) => page.annotations.some((item) => item.type === "cover"));
  const thumbnail = (page: EditorPage) => page.annotations.length > 0
    && <AnnotationLayer page={page} annotations={page.annotations} scale={260 / page.width} />;

  if (saved.finished) {
    return (
      <Workspace tool={TOOL}>
        <FinishedView
          tool={TOOL} {...saved.finished} fileName={fileName} pageCount={pages.length}
          pages={pages.slice(0, 3).map((page) => ({ preview: previewOf(page), overlay: thumbnail(page) }))}
          onBack={saved.clear} onNewFile={startOver}
        >
          {hasCover && <CoverWarning />}
        </FinishedView>
      </Workspace>
    );
  }

  const position = Math.max(0, pages.findIndex((page) => page.id === currentId));
  const current = pages[position];
  const activeTool = TOOLS.find(({ id }) => id === tool)!;
  const changes = current.annotations.length;

  const chooseTool = (id: Tool) => {
    setTool(id);
    setSelection(null);
  };

  /** The way to add something without pointing at the page. */
  const addToMiddle = () => {
    const middle = { x: current.width / 2, y: current.height / 2 };
    if (tool === "select" || tool === "draw") return;
    if (tool === "image") return pickImage(current.id, middle);
    const text = "New text";
    const size = tool === "text" ? measureText(text, toolStyle.fontSize) : { width: 180, height: 100 };
    addItem(current.id, {
      type: tool, ...size, x: middle.x - size.width / 2, y: middle.y - size.height / 2, ...(tool === "text" && { text }),
    });
  };

  const save = () => {
    if (!enforce(1)) return;
    setSheet(null);
    void saved.save(async () => {
      const bytes = await saveEditedPdf(pages, (id) => loadForSaving(documents.get(id)!.file), rasterizeText);
      consume(1);
      return bytes;
    });
  };

  const removePage = (page: EditorPage) => {
    changePages((all) => (all.length > 1 ? all.filter((other) => other.id !== page.id) : all));
    setCurrentId((pages[position + 1] ?? pages[position - 1]).id);
  };

  const pageButtons = (
    <div className="flex flex-wrap gap-2">
      <Button icon={ArrowUp} disabled={position === 0} onClick={() => stepPage(current.id, "earlier")} className="px-3">Earlier</Button>
      <Button icon={ArrowDown} disabled={position === pages.length - 1} onClick={() => stepPage(current.id, "later")} className="px-3">Later</Button>
      <Button kind="danger" icon={Trash2} disabled={pages.length === 1} onClick={() => removePage(current)} className="px-3">Delete</Button>
    </div>
  );
  const pageGrid = (className: string) => (
    <PageGrid
      label="Pages" className={className}
      pages={pages.map((page, index) => ({
        id: page.id,
        preview: previewOf(page) ?? { width: page.width, height: page.height, url: "" },
        current: page.id === current.id,
        overlay: thumbnail(page),
        label: `${index + 1}. Show page${page.annotations.length ? `, ${count(page.annotations.length, "change")}` : ""}`,
        caption: index + 1,
      }))}
      onToggle={showPage}
      move={{
        group: (id) => [id],
        onDrop: (id, overId) => {
          changePages((all) => moveItems(all, [id], id, overId));
          setCurrentId(id);
        },
        onStep: stepPage,
      }}
    />
  );
  const addPagesButton = (
    <Button icon={opening ? LoaderCircle : FilePlus2} disabled={opening !== null} onClick={() => pagesInput.current?.click()} className="w-full flex-none px-2.5">
      {opening ? "Opening" : "Add pages"}
    </Button>
  );
  const fileSettings = (
    <>
      <FileNameField value={name} onChange={setName} />
      <p className="text-sm text-muted">Saving uses one of your free files. You have {remaining} of {limit} left.</p>
    </>
  );

  const toolSettings = tool !== "select" && (
    <>
      <PanelTitle>{activeTool.label}</PanelTitle>
      <p className="text-muted">{activeTool.hint}</p>
      <ToolSettings type={tool} style={toolStyle} onChange={(updates) => setToolStyle((prev) => ({ ...prev, ...updates }))} />
      {tool !== "draw" && <Button onClick={addToMiddle}>Add to the middle of page {position + 1}</Button>}
      {tool === "cover" && <CoverWarning />}
    </>
  );
  const itemSettings = selected && (
    <>
      <ItemSettings key={selected.id} item={selected} onChange={changeSelected} onAction={actOnSelection} />
      {selected.type === "cover" && <CoverWarning />}
    </>
  );
  const pageSettings = (
    <>
      <div>
        <PanelTitle>Page {position + 1}</PanelTitle>
        <div className="mt-4">{pageButtons}</div>
      </div>
      <div>
        <h3 className="text-sm font-semibold">Changes on this page</h3>
        {changes === 0
          ? <p className="mt-1.5 text-sm text-muted">None yet. Choose a tool above to add something.</p>
          : (
            <ul className="mt-1.5 -ml-2">
              {current.annotations.map((item) => (
                <li key={item.id}>
                  <button
                    type="button" onClick={() => { select(current.id, item.id); setSheet(null); stage.current?.focus({ preventScroll: true }); }}
                    className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-left hover:bg-tint"
                  >
                    <span className="font-medium">{ITEM_NAMES[item.type]}</span>
                    <span className="min-w-0 flex-1 truncate text-sm text-muted">{item.text}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
      </div>
      <div className="flex flex-col gap-3 border-t border-line pt-5">{fileSettings}</div>
    </>
  );
  const saveLabel = saved.saving
    ? <><LoaderCircle aria-hidden className="size-5 animate-spin" />Saving</>
    : <><Download aria-hidden className="size-[18px]" /><span>Save<span className="max-lg:hidden"> edited</span> PDF</span></>;

  const toolButtons = (className: string) => TOOLS.map(({ id, icon: Icon, label }) => (
    <button
      key={id} type="button" aria-pressed={tool === id} onClick={() => chooseTool(id)}
      className={`flex h-[58px] flex-none flex-col items-center justify-center gap-1 rounded-[10px] text-[13px] font-semibold hover:bg-tint aria-pressed:bg-brand aria-pressed:text-on-brand ${className}`}
    >
      <Icon aria-hidden className="size-[21px]" />{label}
    </button>
  ));

  return (
    <Workspace
      tool={TOOL} compact
      barButtons={(
        <div inert={saved.saving} className="flex flex-1 items-center lg:hidden">
          <IconButton label="Undo" icon={Undo2} disabled={!history.canUndo} onClick={history.undo} />
          <IconButton label="Redo" icon={Redo2} disabled={!history.canRedo} onClick={history.redo} />
          <IconButton label="Options" icon={Ellipsis} aria-haspopup="dialog" onClick={() => setSheet("options")} />
          <Button kind="primary" onClick={save} className="ml-auto mr-1">{saveLabel}</Button>
        </div>
      )}
    >
      <div role="toolbar" aria-label="Editing tools" inert={saved.saving} className="hidden h-[74px] flex-none items-center gap-0.5 border-b border-line bg-surface px-5 lg:flex">
        {[{ label: "Undo", icon: Undo2, on: history.canUndo, run: history.undo }, { label: "Redo", icon: Redo2, on: history.canRedo, run: history.redo }].map(({ label, icon: Icon, on, run }) => (
          <button
            key={label} type="button" disabled={!on} onClick={run}
            className="flex h-[58px] w-16 flex-col items-center justify-center gap-1 rounded-[10px] text-[13px] font-semibold hover:bg-tint disabled:pointer-events-none disabled:opacity-50"
          >
            <Icon aria-hidden className="size-[21px]" />{label}
          </button>
        ))}
        <span aria-hidden className="mx-2 h-9 w-px bg-line" />
        {toolButtons("w-[76px]")}
        <span className="flex-1" />
        <Zoom value={zoom} fit={fitOf(current) / FULL_SIZE} onChange={setZoom} />
      </div>

      <div inert={saved.saving} className="relative flex min-h-0 flex-1">
        <aside aria-label="Pages" data-rail className="hidden w-44 flex-none flex-col gap-3 border-r border-line bg-surface pt-4 lg:flex">
          <div className="px-3.5">{addPagesButton}</div>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-4">{pageGrid("grid-cols-1 gap-3")}</div>
        </aside>

        <section aria-label="Document" className="relative flex min-w-0 flex-1 flex-col bg-canvas">
          {errors.length > 0 && <div className="p-3 lg:px-6"><Notice messages={errors} onClose={() => setErrors([])} /></div>}
          <div
            ref={stageRef}
            tabIndex={0} role="region" aria-label="Pages of the document" onScroll={followScroll} onKeyDown={handleKeys}
            className="min-h-0 flex-1 overflow-auto -outline-offset-4!"
          >
            <div
              className="flex w-max min-w-full flex-col gap-7 px-3 pb-24 pt-3 lg:px-8 lg:pt-7"
              // Pressing next to the pages lets go of the selected item.
              onClick={(event) => event.target === event.currentTarget && setSelection(null)}
            >
              {scale > 0 && pages.map((page, index) => (
                <PageCanvas
                  key={page.id} page={page} number={index + 1} scale={scaleOf(page)} tool={tool} toolStyle={toolStyle}
                  pdf={page.source.kind === "pdf" ? documents.get(page.source.documentId)?.pdf : undefined}
                  preview={previews[page.id]}
                  selectedId={selection?.pageId === page.id ? selection.id : null}
                  onSelect={select} onAdd={addItem} onReplace={replaceItem} onPickImage={pickImage} onAction={actOnSelection}
                />
              ))}
            </div>
          </div>
          <div className="pointer-events-none absolute inset-x-3 bottom-3 flex justify-between lg:hidden">
            <Button icon={LayoutGrid} aria-haspopup="dialog" onClick={() => setSheet("pages")} className="pointer-events-auto border-line! px-3.5">
              <span className="sr-only">Pages: </span>{position + 1} of {pages.length}
            </Button>
            <div className="pointer-events-auto"><Zoom small value={zoom} fit={fitOf(current) / FULL_SIZE} onChange={setZoom} /></div>
          </div>
        </section>

        <aside aria-label="Settings" className="hidden w-[300px] flex-none flex-col gap-6 overflow-y-auto border-l border-line bg-surface p-6 lg:flex">
          {itemSettings || toolSettings || pageSettings}
        </aside>
      </div>
      <p role="status" className="sr-only">
        {selected && `${ITEM_NAMES[selected.type]} selected. Arrow keys move it, Delete removes it.`}
      </p>

      <div inert={saved.saving} className="flex-none border-t border-line bg-surface lg:hidden">
        {(selected || tool !== "select") && (
          <section aria-label="Quick settings" className="flex flex-col gap-3 border-b border-line px-4 py-3">
            {selected
              ? <QuickSettings item={selected} onChange={changeSelected} onAction={actOnSelection} />
              : <p className="text-sm text-muted">{activeTool.hint}</p>}
          </section>
        )}
        <div role="toolbar" aria-label="Editing tools" className="flex gap-0.5 overflow-x-auto px-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 [scrollbar-width:none]">
          {toolButtons("w-[68px]")}
        </div>
      </div>

      <div className="hidden lg:block">
        <ActionBar name={`Page ${position + 1} of ${pages.length}`} detail={changes ? `${count(changes, "change")} on this page` : "No changes on this page"}>
          <Button kind="bar-quiet" onClick={startOver} disabled={saved.saving} className={secondAction}>Use another file</Button>
          <Button kind="bar" onClick={save} disabled={saved.saving} className={mainAction}>{saveLabel}</Button>
        </ActionBar>
      </div>

      <Dialog title="Pages" shape="sheet" open={sheet === "pages"} onClose={() => setSheet(null)}>
        <div className="flex flex-col gap-4">
          {pageGrid("grid-cols-3 gap-3 sm:grid-cols-5")}
          <h3 className="text-sm font-semibold">Page {position + 1}</h3>
          {pageButtons}
          {addPagesButton}
        </div>
      </Dialog>
      <Dialog title="Options" shape="sheet" open={sheet === "options"} onClose={() => setSheet(null)}>
        <div className="flex flex-col gap-6">
          {itemSettings || toolSettings}
          {fileSettings}
          <div className="flex flex-wrap gap-2 border-t border-line pt-5">
            <Button icon={theme === "dark" ? Sun : Moon} onClick={toggleTheme}>{theme === "dark" ? "Light colors" : "Dark colors"}</Button>
            <Button onClick={startOver}>Use another file</Button>
          </div>
        </div>
      </Dialog>
      <LimitDialog />
      <input ref={imageInput} type="file" accept="image/png,image/jpeg" aria-label="Choose a picture" className="hidden" onChange={placeImage} />
      <input ref={pagesInput} type="file" multiple accept="application/pdf,image/png,image/jpeg" aria-label="Choose pages to add" className="hidden" onChange={addPages} />
    </Workspace>
  );
}
