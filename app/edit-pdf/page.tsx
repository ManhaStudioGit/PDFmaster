"use client";

import { useCallback, useMemo, useReducer, useRef, useState } from "react";
import { useDropzone } from "react-dropzone";
import {
  Upload, Download, Loader2, CheckCircle2, Type, Image as ImageIcon,
  Square, Circle, Pencil, MousePointer, Trash2, Undo2, Redo2, Eraser,
  RotateCw, Palette, Plus, FileText,
} from "lucide-react";
import Link from "next/link";
import ErrorNotice from "../components/ErrorNotice";
import LoadingPages from "../components/LoadingPages";
import { useUsage } from "../components/UsageProvider";
import { PICTURE_FAILED, loadForSaving, measureText, pdfBlob, rasterizeText, readPicture } from "../lib/browser";
import { NOT_A_PDF, SAVE_FAILED, describeError } from "../lib/pdfErrors";
import { renderPreviews, type Progress } from "../lib/pdfjs";
import { fitInside, saveEditedPdf, type Annotation } from "../lib/pdf/edit.ts";
import type { Point } from "../lib/pdf/geometry.ts";
import { useDownload } from "../lib/useDownload";
import PageCanvas, { type Tool } from "./PageCanvas";
import { clearPictures } from "./drawing";
import { EMPTY_EDITOR, editorReducer, withAnnotations, type EditorPage } from "./editorState";

const TOOLS = [
  { id: "select", icon: MousePointer, label: "Select / Move" },
  { id: "text", icon: Type, label: "Add Text" },
  { id: "image", icon: ImageIcon, label: "Add Image" },
  { id: "rectangle", icon: Square, label: "Rectangle" },
  { id: "circle", icon: Circle, label: "Circle" },
  { id: "draw", icon: Pencil, label: "Freehand Draw" },
  { id: "cover", icon: Eraser, label: "Cover" },
] as const;

const A4 = { width: 595, height: 842 };
const OPEN_FAILED = "This PDF couldn't be opened. Try another copy of the file.";

function CoverWarning() {
  return (
    <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-2">
      Cover only hides content. The text underneath can still be copied from the file. To remove
      it for good, use <Link href="/redact-pdf" className="font-semibold underline">Redact PDF</Link>.
    </p>
  );
}

/** Shows a picture on an A4 page exactly as it will be saved. */
async function previewPicturePage(imageData: string, picture: { width: number; height: number }) {
  const image = new Image();
  image.src = imageData;
  await image.decode();
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = A4.width * scale;
  canvas.height = A4.height * scale;
  const context = canvas.getContext("2d")!;
  context.scale(scale, scale);
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, A4.width, A4.height);
  const box = fitInside(picture, A4, 20);
  context.drawImage(image, box.x, box.y, box.width, box.height);
  return canvas.toDataURL("image/jpeg", 0.9);
}

export default function EditPDF() {
  const [file, setFile] = useState<File | null>(null);
  const [tool, setTool] = useState<Tool>("select");
  const [{ pages, past, future }, dispatch] = useReducer(editorReducer, EMPTY_EDITOR);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedPageId, setSelectedPageId] = useState<string | null>(null);
  const [loading, setLoading] = useState<Progress | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloadUrl, setDownload] = useDownload();
  const { enforce, consume } = useUsage();

  const [drawColor, setDrawColor] = useState("#000000");
  const [textColor, setTextColor] = useState("#000000");
  const [fontSize, setFontSize] = useState(16);
  const [strokeWidth, setStrokeWidth] = useState(3);
  const toolStyle = useMemo(
    () => ({ drawColor, textColor, fontSize, strokeWidth }),
    [drawColor, textColor, fontSize, strokeWidth],
  );

  /** Every PDF that pages come from: the opened file and any added later. */
  const documents = useRef(new Map<string, File>());
  const imagePlace = useRef<{ pageId: string; point: Point } | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const imagePageInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);

  const reset = useCallback(() => {
    setFile(null);
    setDownload(null);
    dispatch({ type: "load", pages: [] });
    setSelectedId(null);
    setSelectedPageId(null);
    setTool("select");
    documents.current.clear();
    clearPictures();
  }, [setDownload]);

  const loadPdfPages = useCallback(async (pdfFile: File): Promise<EditorPage[]> => {
    setLoading({ current: 0, total: 0 });
    try {
      const previews = await renderPreviews(pdfFile, { forEditing: true, onProgress: setLoading });
      const documentId = crypto.randomUUID();
      documents.current.set(documentId, pdfFile);
      return previews.map((preview, index) => ({
        ...preview, id: `${documentId}-${index}`, source: { kind: "pdf", documentId, index }, annotations: [],
      }));
    } finally {
      setLoading(null);
    }
  }, []);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;
    reset();
    setError(null);
    setFile(acceptedFiles[0]);
    try {
      const loaded = await loadPdfPages(acceptedFiles[0]);
      dispatch({ type: "load", pages: loaded });
      setSelectedPageId(loaded[0].id);
    } catch (err) {
      reset();
      setError(describeError(err, OPEN_FAILED));
    }
  }, [reset, loadPdfPages]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, onDropRejected: () => setError(NOT_A_PDF), accept: { "application/pdf": [".pdf"] }, maxFiles: 1,
  });

  // ---------- Annotations ----------
  const selectAnnotation = useCallback((pageId: string, annotationId: string | null) => {
    setSelectedPageId(pageId);
    setSelectedId(annotationId);
  }, []);

  const addAnnotation = useCallback((pageId: string, annotation: Annotation) => {
    dispatch({ type: "change", update: withAnnotations(pageId, (all) => [...all, annotation]) });
    selectAnnotation(pageId, annotation.id);
  }, [selectAnnotation]);

  const replaceAnnotation = useCallback((pageId: string, annotation: Annotation) => {
    dispatch({
      type: "change",
      update: withAnnotations(pageId, (all) => all.map((a) => (a.id === annotation.id ? annotation : a))),
    });
  }, []);

  const pickImage = useCallback((pageId: string, point: Point) => {
    imagePlace.current = { pageId, point };
    imageInputRef.current?.click();
  }, []);

  const handleUndo = () => { dispatch({ type: "undo" }); setSelectedId(null); };
  const handleRedo = () => { dispatch({ type: "redo" }); setSelectedId(null); };

  const selectedPage = pages.find((p) => p.id === selectedPageId);
  const selectedAnnotation = selectedPage?.annotations.find((a) => a.id === selectedId);

  const updateSelected = (updates: Partial<Annotation>) => {
    if (!selectedAnnotation || !selectedPageId) return;
    const updated = { ...selectedAnnotation, ...updates };
    if (updated.type === "text") Object.assign(updated, measureText(updated.text ?? "", updated.fontSize));
    dispatch({
      type: "change",
      key: `${updated.id}:${Object.keys(updates)}`,
      update: withAnnotations(selectedPageId, (all) => all.map((a) => (a.id === updated.id ? updated : a))),
    });
  };

  const deleteSelected = () => {
    if (!selectedId || !selectedPageId) return;
    dispatch({ type: "change", update: withAnnotations(selectedPageId, (all) => all.filter((a) => a.id !== selectedId)) });
    setSelectedId(null);
  };

  const placeImage = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0];
    event.target.value = "";
    const place = imagePlace.current;
    if (!picked || !place) return;
    setError(null);
    try {
      const { imageData, width, height } = await readPicture(picked);
      const scale = Math.min(1, 250 / Math.max(width, height));
      addAnnotation(place.pageId, {
        id: crypto.randomUUID(), type: "image", imageData, rotation: 0,
        x: place.point.x - (width * scale) / 2, y: place.point.y - (height * scale) / 2,
        width: width * scale, height: height * scale,
        fontSize, color: "#000000", fillColor: "transparent", strokeWidth: 0,
      });
      setTool("select");
    } catch (err) {
      setError(describeError(err, PICTURE_FAILED));
    }
  };

  // ---------- Page management ----------
  const deletePage = (pageId: string) => {
    if (pages.length <= 1) return;
    dispatch({ type: "change", update: (all) => all.filter((p) => p.id !== pageId) });
    if (selectedPageId === pageId) {
      setSelectedId(null);
      setSelectedPageId(null);
    }
  };

  const movePage = (index: number, step: -1 | 1) => {
    dispatch({
      type: "change",
      update: (all) => {
        const moved = [...all];
        [moved[index], moved[index + step]] = [moved[index + step], moved[index]];
        return moved;
      },
    });
  };

  const addImageAsPage = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0];
    event.target.value = "";
    if (!picked) return;
    setError(null);
    try {
      const { imageData, width, height } = await readPicture(picked);
      const added: EditorPage = {
        ...A4, id: crypto.randomUUID(), annotations: [],
        source: { kind: "image", imageData },
        url: await previewPicturePage(imageData, { width, height }),
      };
      dispatch({ type: "change", update: (all) => [...all, added] });
    } catch (err) {
      setError(describeError(err, PICTURE_FAILED));
    }
  };

  const addPdfPages = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0];
    event.target.value = "";
    if (!picked) return;
    setError(null);
    try {
      const added = await loadPdfPages(picked);
      dispatch({ type: "change", update: (all) => [...all, ...added] });
    } catch (err) {
      setError(describeError(err, OPEN_FAILED));
    }
  };

  // ---------- Save ----------
  const hasCover = pages.some((p) => p.annotations.some((a) => a.type === "cover"));

  const handleSave = async () => {
    if (!file || pages.length === 0) return;
    if (!enforce(1)) return;
    setIsProcessing(true);
    setError(null);
    setDownload(null);
    try {
      const saved = await saveEditedPdf(
        pages, (documentId) => loadForSaving(documents.current.get(documentId)!), rasterizeText);
      setDownload(pdfBlob(saved));
      consume(1);
    } catch (err) {
      setError(describeError(err, SAVE_FAILED));
    } finally {
      setIsProcessing(false);
    }
  };

  if (downloadUrl) {
    return (
      <div className="max-w-md mx-auto p-6 mt-10">
        <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm text-center space-y-4">
          <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center"><CheckCircle2 className="w-8 h-8 text-green-600" /></div>
          <h2 className="text-2xl font-bold text-gray-800">Your edited PDF is ready</h2>
          <p className="text-sm text-gray-500">{pages.length} {pages.length === 1 ? "page" : "pages"}</p>
          {hasCover && <CoverWarning />}
          <div className="flex flex-col space-y-3 pt-2">
            <a href={downloadUrl} download={`edited-${file?.name || "document.pdf"}`} className="flex items-center justify-center space-x-2 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-lg"><Download className="w-5 h-5" /><span>Download Edited PDF</span></a>
            <button onClick={reset} className="flex items-center justify-center space-x-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 px-6 rounded-lg"><Upload className="w-5 h-5" /><span>Edit Another</span></button>
            <button onClick={() => setDownload(null)} className="text-sm text-indigo-600 hover:underline">Back to editing</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 w-full">
      <h1 className="text-3xl font-bold text-center text-gray-800">Edit PDF</h1>
      <p className="text-center text-gray-500">Add text, pictures, shapes and drawings. Add, move or delete pages.</p>
      <ErrorNotice message={error} />
      <LoadingPages progress={loading} />

      {!file && (
        <div {...getRootProps()} className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors max-w-3xl mx-auto ${isDragActive ? "border-indigo-500 bg-indigo-50" : "border-gray-300 hover:border-indigo-400"}`}>
          <input {...getInputProps()} />
          <Upload className="w-10 h-10 mx-auto text-gray-400 mb-2" />
          <p className="text-base font-medium text-gray-700">{isDragActive ? "Drop PDF here..." : "Drag & drop a PDF here"}</p>
        </div>
      )}

      {pages.length > 0 && (
        <div className="flex flex-col lg:flex-row gap-4 w-full">
          {/* Left: Tools */}
          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-3 lg:w-64 flex-shrink-0">
            <h3 className="text-sm font-bold text-gray-700 mb-2">Tools</h3>
            {TOOLS.map((t) => (
              <button key={t.id} onClick={() => { setTool(t.id); setSelectedId(null); }}
                className={`w-full flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${tool === t.id ? "bg-indigo-600 text-white" : "bg-gray-50 text-gray-700 hover:bg-gray-100"}`}>
                <t.icon className="w-4 h-4" /><span>{t.label}</span>
              </button>
            ))}

            {tool === "cover" && <CoverWarning />}
            {tool === "image" && <p className="text-xs text-gray-600">Click or tap a page to choose a picture for that spot.</p>}

            {(tool === "draw" || tool === "rectangle" || tool === "circle") && (
              <div className="space-y-2 pt-2 border-t">
                <label className="text-xs font-medium text-gray-700 flex items-center space-x-1"><Palette className="w-3 h-3" /><span>Stroke Color</span></label>
                <input type="color" value={drawColor} onChange={(e) => setDrawColor(e.target.value)} className="w-full h-10 rounded border border-gray-300 cursor-pointer" />
                <label className="text-xs font-medium text-gray-700">Stroke Width: {strokeWidth}px</label>
                <input type="range" min="1" max="20" value={strokeWidth} onChange={(e) => setStrokeWidth(Number(e.target.value))} className="w-full accent-indigo-600" />
              </div>
            )}
            {tool === "text" && (
              <div className="space-y-2 pt-2 border-t">
                <label className="text-xs font-medium text-gray-700">Text Color</label>
                <input type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} className="w-full h-10 rounded border border-gray-300 cursor-pointer" />
                <label className="text-xs font-medium text-gray-700">Font Size: {fontSize}px</label>
                <input type="range" min="8" max="72" value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-full accent-indigo-600" />
              </div>
            )}

            <div className="border-t pt-2 space-y-2">
              <div className="flex space-x-2">
                <button onClick={handleUndo} disabled={past.length === 0} className="flex-1 flex items-center justify-center space-x-1 px-2 py-2 rounded-lg text-sm font-medium bg-gray-50 text-gray-700 hover:bg-gray-100 disabled:opacity-40">
                  <Undo2 className="w-4 h-4" /><span>Undo</span>
                </button>
                <button onClick={handleRedo} disabled={future.length === 0} className="flex-1 flex items-center justify-center space-x-1 px-2 py-2 rounded-lg text-sm font-medium bg-gray-50 text-gray-700 hover:bg-gray-100 disabled:opacity-40">
                  <Redo2 className="w-4 h-4" /><span>Redo</span>
                </button>
              </div>
              {selectedId && (
                <button onClick={deleteSelected} className="w-full flex items-center justify-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium bg-red-50 text-red-700 hover:bg-red-100">
                  <Trash2 className="w-4 h-4" /><span>Delete Selected</span>
                </button>
              )}
            </div>
          </div>

          {/* Center: All pages (full width) */}
          <div className="flex-grow min-w-0 bg-gray-100 p-4 rounded-xl border border-gray-200 flex flex-col items-center space-y-8 min-h-[600px] overflow-x-auto">
            {pages.map((page, index) => (
              <PageCanvas
                key={page.id}
                page={page}
                number={index + 1}
                tool={tool}
                toolStyle={toolStyle}
                selectedId={selectedPageId === page.id ? selectedId : null}
                onSelect={selectAnnotation}
                onAdd={addAnnotation}
                onReplace={replaceAnnotation}
                onPickImage={pickImage}
              />
            ))}
          </div>

          {/* Right: Page management + Properties */}
          <div className="space-y-4 lg:w-72 flex-shrink-0">
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-gray-700 flex items-center space-x-2"><FileText className="w-4 h-4" /><span>Pages ({pages.length})</span></h3>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {pages.map((page, idx) => (
                  <div key={page.id} className={`flex items-center space-x-2 p-2 rounded-lg border ${selectedPageId === page.id ? "border-indigo-500 bg-indigo-50" : "border-gray-200"}`}>
                    <button onClick={() => selectAnnotation(page.id, null)} className="flex-1 text-left text-xs font-medium text-gray-700 truncate">
                      Page {idx + 1}
                    </button>
                    <div className="flex space-x-1">
                      <button aria-label={`Move page ${idx + 1} up`} onClick={() => movePage(idx, -1)} disabled={idx === 0} className="text-gray-500 hover:text-indigo-600 disabled:opacity-30 text-xs">↑</button>
                      <button aria-label={`Move page ${idx + 1} down`} onClick={() => movePage(idx, 1)} disabled={idx === pages.length - 1} className="text-gray-500 hover:text-indigo-600 disabled:opacity-30 text-xs">↓</button>
                      <button aria-label={`Delete page ${idx + 1}`} onClick={() => deletePage(page.id)} disabled={pages.length === 1} className="text-red-500 hover:text-red-700 disabled:opacity-30 text-xs">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="border-t pt-2 space-y-2">
                <button onClick={() => imagePageInputRef.current?.click()} className="w-full flex items-center justify-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium bg-green-50 text-green-700 hover:bg-green-100">
                  <Plus className="w-4 h-4" /><span>Add Image as Page</span>
                </button>
                <button onClick={() => pdfInputRef.current?.click()} className="w-full flex items-center justify-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium bg-blue-50 text-blue-700 hover:bg-blue-100">
                  <FileText className="w-4 h-4" /><span>Add PDF Pages</span>
                </button>
              </div>
            </div>

            {selectedAnnotation && (
              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-3">
                <h3 className="text-sm font-bold text-gray-700 flex items-center space-x-2"><Palette className="w-4 h-4" /><span>Properties</span></h3>
                <p className="text-xs text-gray-500 uppercase font-bold">{selectedAnnotation.type}</p>

                {(selectedAnnotation.type === "text" || selectedAnnotation.type === "rectangle" || selectedAnnotation.type === "circle" || selectedAnnotation.type === "draw") && (
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-700">Stroke Color</label>
                    <input type="color" value={selectedAnnotation.color} onChange={(e) => updateSelected({ color: e.target.value })} className="w-full h-10 rounded border border-gray-300 cursor-pointer" />
                  </div>
                )}
                {(selectedAnnotation.type === "rectangle" || selectedAnnotation.type === "circle" || selectedAnnotation.type === "cover") && (
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-700">Fill Color</label>
                    <input type="color" value={selectedAnnotation.fillColor === "transparent" ? "#ffffff" : selectedAnnotation.fillColor} onChange={(e) => updateSelected({ fillColor: e.target.value })} className="w-full h-10 rounded border border-gray-300 cursor-pointer" />
                  </div>
                )}
                {selectedAnnotation.type === "text" && (
                  <>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-gray-700">Font Size: {selectedAnnotation.fontSize}px</label>
                      <input type="range" min="8" max="72" value={selectedAnnotation.fontSize} onChange={(e) => updateSelected({ fontSize: Number(e.target.value) })} className="w-full accent-indigo-600" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-gray-700">Edit Text</label>
                      <textarea value={selectedAnnotation.text || ""} onChange={(e) => updateSelected({ text: e.target.value })} className="w-full p-2 border border-gray-300 rounded text-sm" rows={3} />
                    </div>
                  </>
                )}
                {(selectedAnnotation.type === "rectangle" || selectedAnnotation.type === "circle" || selectedAnnotation.type === "draw") && (
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-700">Stroke Width: {selectedAnnotation.strokeWidth}px</label>
                    <input type="range" min="1" max="20" value={selectedAnnotation.strokeWidth} onChange={(e) => updateSelected({ strokeWidth: Number(e.target.value) })} className="w-full accent-indigo-600" />
                  </div>
                )}
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-700 flex items-center space-x-1"><RotateCw className="w-3 h-3" /><span>Rotation: {Math.round((selectedAnnotation.rotation * 180) / Math.PI)}°</span></label>
                  <input type="range" min="-180" max="180" value={Math.round((selectedAnnotation.rotation * 180) / Math.PI)} onChange={(e) => updateSelected({ rotation: (Number(e.target.value) * Math.PI) / 180 })} className="w-full accent-indigo-600" />
                </div>
              </div>
            )}

            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-3">
              <button onClick={handleSave} disabled={isProcessing || pages.length === 0}
                className="w-full flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white font-semibold py-3 rounded-lg transition-all">
                {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
                <span>{isProcessing ? "Saving..." : "Save PDF"}</span>
              </button>
              <button onClick={reset} className="w-full text-sm text-indigo-600 hover:underline">Choose another file</button>
            </div>
          </div>
        </div>
      )}

      <input ref={imageInputRef} type="file" accept="image/png,image/jpeg" className="hidden" onChange={placeImage} />
      <input ref={imagePageInputRef} type="file" accept="image/png,image/jpeg" className="hidden" onChange={addImageAsPage} />
      <input ref={pdfInputRef} type="file" accept="application/pdf" className="hidden" onChange={addPdfPages} />
    </div>
  );
}
