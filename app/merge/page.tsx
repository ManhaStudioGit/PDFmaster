"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { useDropzone } from "react-dropzone";
import { PDFDocument } from "pdf-lib";
import * as pdfjsLib from "pdfjs-dist";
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
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Upload, Download, X, Loader2, GripVertical } from "lucide-react";

// Configure PDF.js worker (use CDN for simplicity in Next.js)
// ✅ NEW (correct filename + reliable CDN)
   pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

// Type for our file items
type PDFItem = {
  id: string;
  file: File;
  thumbnail: string | null;
  pageCount: number;
};

// ---------- Sortable Thumbnail Card ----------
function SortableCard({
  item,
  onRemove,
}: {
  item: PDFItem;
  onRemove: (id: string) => void;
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
      className="relative flex flex-col items-center bg-white border border-gray-200 rounded-lg p-2 shadow-sm hover:shadow-md transition-shadow"
    >
      {/* Drag Handle */}
      <button
        {...attributes}
        {...listeners}
        className="absolute top-1 left-1 cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-700 p-1"
        title="Drag to reorder"
      >
        <GripVertical className="w-4 h-4" />
      </button>

      {/* Remove Button */}
      <button
        onClick={() => onRemove(item.id)}
        className="absolute top-1 right-1 bg-red-500 hover:bg-red-600 text-white rounded-full p-1"
        title="Remove"
      >
        <X className="w-3 h-3" />
      </button>

      {/* Thumbnail */}
      <div className="w-24 h-32 bg-gray-100 rounded flex items-center justify-center overflow-hidden border">
        {item.thumbnail ? (
          <img
            src={item.thumbnail}
            alt={item.file.name}
            className="w-full h-full object-contain"
          />
        ) : (
          <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
        )}
      </div>

      {/* File Name */}
      <p className="text-xs text-gray-700 mt-2 text-center truncate w-full px-1" title={item.file.name}>
        {item.file.name}
      </p>
      <p className="text-[10px] text-gray-500">
        {item.pageCount} page{item.pageCount !== 1 ? "s" : ""}
      </p>
    </div>
  );
}

// ---------- Main Component ----------
export default function MergePDF() {
  const [items, setItems] = useState<PDFItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [statusText, setStatusText] = useState("");

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  // Generate thumbnail + page count when a file is added
  const generateThumbnail = async (file: File): Promise<{ thumbnail: string; pageCount: number }> => {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const page = await pdf.getPage(1);

    // Render at low scale for fast thumbnails
    const viewport = page.getViewport({ scale: 0.4 });
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d")!;
    canvas.height = viewport.height;
    canvas.width = viewport.width;

    await page.render({ canvas, canvasContext: context, viewport }).promise;
    const thumbnail = canvas.toDataURL("image/jpeg", 0.7);

    return { thumbnail, pageCount: pdf.numPages };
  };

  // Handle drop
  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const pdfFiles = acceptedFiles.filter((f) => f.type === "application/pdf");

    for (const file of pdfFiles) {
      const id = `${file.name}-${Date.now()}-${Math.random()}`;
      // Add placeholder first
      setItems((prev) => [...prev, { id, file, thumbnail: null, pageCount: 0 }]);

      // Generate thumbnail in background
      try {
        const { thumbnail, pageCount } = await generateThumbnail(file);
        setItems((prev) =>
          prev.map((it) => (it.id === id ? { ...it, thumbnail, pageCount } : it))
        );
      } catch (err) {
        console.error("Thumbnail error:", err);
      }
    }
    setDownloadUrl(null);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"] },
  });

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
    setDownloadUrl(null);
  };

  // Handle drag-end reorder
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setItems((prev) => {
        const oldIndex = prev.findIndex((i) => i.id === active.id);
        const newIndex = prev.findIndex((i) => i.id === over.id);
        return arrayMove(prev, oldIndex, newIndex);
      });
    }
  };

  // Merge with real progress
  const handleMerge = async () => {
    if (items.length < 2) {
      alert("Please upload at least 2 PDF files to merge.");
      return;
    }

    setIsProcessing(true);
    setProgress(0);
    setStatusText("Starting merge...");
    setDownloadUrl(null);

    try {
      const mergedPdf = await PDFDocument.create();
      const total = items.length;

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        setStatusText(`Processing ${i + 1} of ${total}: ${item.file.name}`);

        const fileBuffer = await item.file.arrayBuffer();
        const pdf = await PDFDocument.load(fileBuffer);
        const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
        copiedPages.forEach((page) => mergedPdf.addPage(page));

        // Update progress after each file
        setProgress(Math.round(((i + 1) / total) * 100));
      }

      setStatusText("Saving final PDF...");
const mergedPdfBytes = await mergedPdf.save();
const blob = new Blob([new Uint8Array(mergedPdfBytes)], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setDownloadUrl(url);
      setStatusText("Done! ✅");
    } catch (error) {
      console.error("Error merging PDFs:", error);
      alert("Failed to merge PDFs. Please try different files.");
      setStatusText("");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold text-center text-gray-800">Merge PDF Files</h1>
      <p className="text-center text-gray-500">
        100% Private. Drag to reorder. Processed in your browser.
      </p>

      {/* Dropzone */}
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
          isDragActive ? "border-blue-500 bg-blue-50" : "border-gray-300 hover:border-blue-400"
        }`}
      >
        <input {...getInputProps()} />
        <Upload className="w-10 h-10 mx-auto text-gray-400 mb-2" />
        <p className="text-base font-medium text-gray-700">
          {isDragActive ? "Drop PDFs here..." : "Drag & drop PDFs here, or click to select"}
        </p>
      </div>

      {/* Thumbnail Grid with Drag-and-Drop */}
      {items.length > 0 && (
        <div className="bg-gray-50 rounded-xl p-4">
          <p className="text-sm text-gray-600 mb-3 font-medium">
            📌 Drag the ⋮⋮ handle to reorder files
          </p>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
                {items.map((item) => (
                  <SortableCard key={item.id} item={item} onRemove={removeItem} />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      )}

      {/* Progress Bar */}
      {isProcessing && (
        <div className="space-y-2">
          <div className="flex justify-between text-sm text-gray-600">
            <span>{statusText}</span>
            <span>{progress}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
            <div
              className="bg-blue-600 h-3 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-col items-center space-y-4">
        {!downloadUrl ? (
          <button
            onClick={handleMerge}
            disabled={items.length < 2 || isProcessing}
            className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white font-semibold py-3 px-8 rounded-lg transition-all"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Merging...</span>
              </>
            ) : (
              <span>Merge {items.length} PDFs</span>
            )}
          </button>
        ) : (
          <a
            href={downloadUrl}
            download="merged-document.pdf"
            className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-8 rounded-lg transition-all"
          >
            <Download className="w-5 h-5" />
            <span>Download Merged PDF</span>
          </a>
        )}
      </div>
    </div>
  );
}