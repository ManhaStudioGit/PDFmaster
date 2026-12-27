"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  horizontalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Upload, Download, Loader2, Check, Square, CheckSquare, Scissors } from "lucide-react";
import ErrorNotice from "../components/ErrorNotice";
import { loadForSaving, pdfBlob } from "../lib/browser";
import { NOT_A_PDF, SAVE_FAILED, describeError } from "../lib/pdfErrors";
import { renderPreviews } from "../lib/pdfjs";
import { extractPages } from "../lib/pdf/pages.ts";
import { useDownload } from "../lib/useDownload";

type PageItem = {
  id: string;
  originalIndex: number;
  thumbnail: string | null;
  isSelected: boolean;
};

// ---------- Sortable Page Card ----------
function SortablePageCard({
  item,
  onToggle,
}: {
  item: PageItem;
  onToggle: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`relative flex flex-col items-center bg-white border rounded-lg p-2 shadow-sm transition-all ${
        item.isSelected ? "border-blue-300" : "border-gray-200 opacity-60 grayscale"
      }`}
    >
      {/* Drag Handle (Top Left) */}
      <div
        {...attributes}
        {...listeners}
        className="absolute top-1 left-1 cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-700 z-10"
        title="Drag to reorder"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="9" cy="5" r="1" fill="currentColor"/><circle cx="9" cy="12" r="1" fill="currentColor"/><circle cx="9" cy="19" r="1" fill="currentColor"/>
          <circle cx="15" cy="5" r="1" fill="currentColor"/><circle cx="15" cy="12" r="1" fill="currentColor"/><circle cx="15" cy="19" r="1" fill="currentColor"/>
        </svg>
      </div>

      {/* Selection Toggle (Top Right) */}
      <button
        onClick={() => onToggle(item.id)}
        className={`absolute top-1 right-1 z-10 p-1 rounded-full transition-colors ${
          item.isSelected ? "bg-blue-500 text-white" : "bg-gray-200 text-gray-500 hover:bg-gray-300"
        }`}
        title={item.isSelected ? "Deselect page" : "Select page"}
      >
        {item.isSelected ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
      </button>

      {/* Thumbnail */}
      <div className="w-20 h-28 bg-gray-100 rounded flex items-center justify-center overflow-hidden border mt-4">
        {item.thumbnail ? (
          <img src={item.thumbnail} alt={`Page ${item.originalIndex + 1}`} className="w-full h-full object-contain" />
        ) : (
          <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
        )}
      </div>

      {/* Page Number */}
      <p className="text-xs font-medium text-gray-700 mt-2">Page {item.originalIndex + 1}</p>
    </div>
  );
}

// Helper to render an X icon for the deselect button
function X(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
    </svg>
  );
}

// ---------- Main Component ----------
export default function SplitPDF() {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PageItem[]>([]);
  const [thumbProgress, setThumbProgress] = useState({ current: 0, total: 0 });
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloadUrl, setDownload] = useDownload();

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const reset = useCallback(() => {
    setFile(null);
    setPages([]);
    setThumbProgress({ current: 0, total: 0 });
    setDownload(null);
  }, [setDownload]);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;
    const pdfFile = acceptedFiles[0];
    reset();
    setError(null);
    setFile(pdfFile);
    try {
      // A small scale keeps large PDFs from freezing the browser
      const previews = await renderPreviews(pdfFile, {
        scale: 0.3, jpegQuality: 0.6, forEditing: true, onProgress: setThumbProgress,
      });
      setPages(previews.map((preview, index) => ({
        id: `page-${index + 1}`,
        originalIndex: index,
        thumbnail: preview.url,
        isSelected: true, // All pages selected by default
      })));
    } catch (err) {
      reset();
      setError(describeError(err, "This PDF couldn't be opened. Try another copy of the file."));
    }
  }, [reset]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    onDropRejected: () => setError(NOT_A_PDF),
    accept: { "application/pdf": [".pdf"] },
    maxFiles: 1, // Only allow 1 file for splitting
  });

  // Any change makes the finished file out of date, so it is cleared
  const changePages = (update: (pages: PageItem[]) => PageItem[]) => {
    setPages(update);
    setDownload(null);
  };

  const togglePage = (id: string) => {
    changePages((prev) => prev.map((p) => (p.id === id ? { ...p, isSelected: !p.isSelected } : p)));
  };

  const selectAll = () => changePages((prev) => prev.map((p) => ({ ...p, isSelected: true })));
  const deselectAll = () => changePages((prev) => prev.map((p) => ({ ...p, isSelected: false })));

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      changePages((prev) => {
        const oldIndex = prev.findIndex((p) => p.id === active.id);
        const newIndex = prev.findIndex((p) => p.id === over.id);
        return arrayMove(prev, oldIndex, newIndex);
      });
    }
  };

  const handleSplit = async () => {
    const selectedPages = pages.filter((p) => p.isSelected);
    if (!file || selectedPages.length === 0) return;

    setIsProcessing(true);
    setError(null);
    setDownload(null);
    try {
      const source = await loadForSaving(file);
      setDownload(pdfBlob(await extractPages(source, selectedPages.map((p) => p.originalIndex))));
    } catch (err) {
      setError(describeError(err, SAVE_FAILED));
    } finally {
      setIsProcessing(false);
    }
  };

  const selectedCount = pages.filter((p) => p.isSelected).length;

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold text-center text-gray-800">Split PDF</h1>
      <p className="text-center text-gray-500">
        Select the pages you want to keep, drag to reorder, and download them as one new PDF.
      </p>
      <ErrorNotice message={error} />

      {/* Dropzone */}
      {!file && (
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${
            isDragActive ? "border-blue-500 bg-blue-50" : "border-gray-300 hover:border-blue-400"
          }`}
        >
          <input {...getInputProps()} />
          <Upload className="w-10 h-10 mx-auto text-gray-400 mb-2" />
          <p className="text-base font-medium text-gray-700">
            {isDragActive ? "Drop PDF here..." : "Drag & drop a PDF here, or click to select"}
          </p>
          <p className="text-xs text-gray-500 mt-1">Only 1 file allowed</p>
        </div>
      )}

      {/* Thumbnail Generation Progress */}
      {thumbProgress.total > 0 && pages.length < thumbProgress.total && (
        <div className="text-center space-y-2">
          <p className="text-sm text-gray-600">Generating previews... {thumbProgress.current} / {thumbProgress.total}</p>
          <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden max-w-md mx-auto">
            <div className="bg-blue-500 h-2 rounded-full transition-all" style={{ width: `${(thumbProgress.current / thumbProgress.total) * 100}%` }} />
          </div>
        </div>
      )}

      {/* Controls & Grid */}
      {pages.length > 0 && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-gray-50 p-3 rounded-lg border">
            <p className="text-sm font-medium text-gray-700">
              {selectedCount} of {pages.length} pages selected
            </p>
            <div className="flex space-x-2">
              <button onClick={selectAll} className="flex items-center space-x-1 text-sm text-blue-600 hover:text-blue-800">
                <CheckSquare className="w-4 h-4" /> <span>Select All</span>
              </button>
              <button onClick={deselectAll} className="flex items-center space-x-1 text-sm text-gray-600 hover:text-gray-800">
                <Square className="w-4 h-4" /> <span>Deselect All</span>
              </button>
            </div>
          </div>

          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={pages.map((p) => p.id)} strategy={horizontalListSortingStrategy}>
              <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-3">
                {pages.map((page) => (
                  <SortablePageCard key={page.id} item={page} onToggle={togglePage} />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      )}

      {/* Action Buttons */}
      {pages.length > 0 && (
      <div className="flex flex-col items-center space-y-4">
        {!downloadUrl ? (
          <button
            onClick={handleSplit}
            disabled={selectedCount === 0 || isProcessing}
            className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white font-semibold py-3 px-8 rounded-lg transition-all"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Splitting...</span>
              </>
            ) : (
              <>
                <Scissors className="w-5 h-5" />
                <span>Split PDF ({selectedCount} {selectedCount === 1 ? "page" : "pages"})</span>
              </>
            )}
          </button>
        ) : (
          <a
            href={downloadUrl}
            download="split-document.pdf"
            className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-8 rounded-lg transition-all"
          >
            <Download className="w-5 h-5" />
            <span>Download Split PDF</span>
          </a>
        )}
        <button onClick={reset} className="text-sm text-blue-600 hover:underline">Choose another file</button>
      </div>
      )}
    </div>
  );
}
