"use client";

import { useState, useCallback, useRef, type PointerEvent } from "react";
import { useDropzone } from "react-dropzone";
import { PDFDocument } from "pdf-lib";
import { Upload, Download, Loader2, CheckCircle2, Square, Trash2, AlertTriangle, ChevronLeft, ChevronRight, Palette } from "lucide-react";
import { useUsage } from "../components/UsageProvider";
import ErrorNotice from "../components/ErrorNotice";
import LoadingPages from "../components/LoadingPages";
import PageStage, { pagePoint } from "../components/PageStage";
import { canvasToBytes, pdfBlob } from "../lib/browser";
import { NOT_A_PDF, SAVE_FAILED, describeError } from "../lib/pdfErrors";
import { openPdf, renderPage, renderPreviews, type PagePreview, type Progress } from "../lib/pdfjs";
import { boxFromPoints, type Box, type Point } from "../lib/pdf/geometry.ts";
import { useDownload } from "../lib/useDownload";
import { useHandedFiles } from "../lib/handedFiles";

/** Smaller marks are treated as an accidental click. */
const MIN_SIZE = 4;


type RedactionBox = Box & {
  id: string;
  pageIndex: number;
  color: string;
};

export default function RedactPDF() {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PagePreview[]>([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [redactions, setRedactions] = useState<RedactionBox[]>([]);
  const [currentBox, setCurrentBox] = useState<Box | null>(null);
  const dragStart = useRef<Point | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [loading, setLoading] = useState<Progress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloadUrl, setDownload] = useDownload();
  const [redactColor, setRedactColor] = useState("#000000");
  
  const { enforce, consume } = useUsage();

  const reset = useCallback(() => {
    setFile(null);
    setDownload(null);
    setRedactions([]);
    setPages([]);
    setCurrentPage(0);
  }, [setDownload]);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;
    reset();
    setError(null);
    setFile(acceptedFiles[0]);
    setLoading({ current: 0, total: 0 });
    try {
      setPages(await renderPreviews(acceptedFiles[0], { onProgress: setLoading }));
    } catch (err) {
      reset();
      setError(describeError(err, "This PDF couldn't be opened. Try another copy of the file."));
    } finally {
      setLoading(null);
    }
  }, [reset]);

  useHandedFiles(onDrop);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, onDropRejected: () => setError(NOT_A_PDF), accept: { "application/pdf": [".pdf"] }, maxFiles: 1,
  });

  const currentPageData = pages[currentPage];
  const currentPageRedactions = redactions.filter((r) => r.pageIndex === currentPage);

  const pointOnPage = (e: PointerEvent<HTMLDivElement>): Point => {
    const { width, height } = currentPageData;
    const point = pagePoint(e, e.currentTarget, width);
    return { x: Math.min(width, Math.max(0, point.x)), y: Math.min(height, Math.max(0, point.y)) };
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStart.current = pointOnPage(e);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragStart.current) setCurrentBox(boxFromPoints(dragStart.current, pointOnPage(e)));
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragStart.current) return;
    const box = boxFromPoints(dragStart.current, pointOnPage(e));
    if (box.width > MIN_SIZE && box.height > MIN_SIZE) {
      setRedactions((prev) => [...prev, {
        ...box, id: crypto.randomUUID(), pageIndex: currentPage, color: redactColor,
      }]);
    }
    cancelDrawing();
  };

  const cancelDrawing = () => {
    dragStart.current = null;
    setCurrentBox(null);
  };

  const removeRedaction = (id: string) => {
    setRedactions((prev) => prev.filter((r) => r.id !== id));
  };

  const handleRedact = async () => {
    if (!file || redactions.length === 0) return;
    if (!enforce(1)) return;

    setIsProcessing(true);
    setError(null);
    setDownload(null);

    try {
      const pdf = await openPdf(file);
      const newPdfDoc = await PDFDocument.create();
      try {
        for (let i = 0; i < pdf.numPages; i++) {
          const { width, height, canvas } = await renderPage(pdf, i + 1, 2);
          const ctx = canvas.getContext("2d")!;
          // Paint over the marked areas, then keep only the resulting picture
          ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
          for (const box of redactions.filter((r) => r.pageIndex === i)) {
            ctx.fillStyle = box.color;
            ctx.fillRect(box.x, box.y, box.width, box.height);
          }
          const image = await newPdfDoc.embedJpg(await canvasToBytes(canvas, "image/jpeg", 0.95));
          newPdfDoc.addPage([width, height]).drawImage(image, { x: 0, y: 0, width, height });
        }
      } finally {
        await pdf.loadingTask.destroy();
      }
      setDownload(pdfBlob(await newPdfDoc.save()));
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
          <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800">Your redacted PDF is ready</h2>
          <p className="text-sm text-gray-500">The marked areas were removed. Every page is now a picture, so text in this copy can&apos;t be selected or searched. Check each page before you share it.</p>
          <div className="flex flex-col space-y-3 pt-2">
            <a href={downloadUrl} download={`redacted-${file?.name || "document.pdf"}`} className="flex items-center justify-center space-x-2 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-lg">
              <Download className="w-5 h-5" /><span>Download Redacted PDF</span>
            </a>
            <button onClick={reset} className="flex items-center justify-center space-x-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 px-6 rounded-lg">
              <Upload className="w-5 h-5" /><span>Redact Another</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full p-6 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-gray-800">Redact PDF</h1>
        <p className="text-gray-500 max-w-2xl mx-auto">
          Drag over anything you want to remove, in any direction. Marked areas are deleted from the new file, not just covered. Every page becomes a picture, so its text can no longer be selected or searched.
        </p>
      </div>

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
        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr_300px] gap-4 w-full">
          {/* Left: Redaction List & Color Picker */}
          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-4 h-fit">
            <h3 className="text-sm font-bold text-gray-700 flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 text-red-500" />
              <span>Redactions ({redactions.length})</span>
            </h3>
            
            {/* Color Picker */}
            <div className="space-y-2 border-b pb-3">
              <label className="text-xs font-medium text-gray-700 flex items-center space-x-2">
                <Palette className="w-3 h-3" />
                <span>Box Color:</span>
              </label>
              <div className="flex items-center space-x-3">
                <input
                  type="color"
                  value={redactColor}
                  onChange={(e) => setRedactColor(e.target.value)}
                  className="w-10 h-10 rounded cursor-pointer border border-gray-300 p-0.5"
                />
                <div className="flex space-x-2">
                  {['#000000', '#ffffff', '#ff0000', '#ffff00'].map((c) => (
                    <button
                      key={c}
                      onClick={() => setRedactColor(c)}
                      aria-label={`Use box color ${c}`}
                      className={`w-6 h-6 rounded border border-gray-300 ${redactColor === c ? 'ring-2 ring-indigo-500 ring-offset-1' : ''}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {redactions.map((r, idx) => (
                <div key={r.id} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                  <button onClick={() => setCurrentPage(r.pageIndex)} className="flex items-center space-x-2">
                    <div className="w-4 h-4 rounded border border-gray-300" style={{ backgroundColor: r.color }}></div>
                    <span className="text-xs font-medium text-gray-600">Area {idx + 1}, page {r.pageIndex + 1}</span>
                  </button>
                  <button onClick={() => removeRedaction(r.id)} aria-label={`Remove area ${idx + 1}`} className="text-red-500 hover:text-red-700">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {redactions.length === 0 && <p className="text-xs text-gray-500">Drag over the page to mark an area.</p>}
            </div>
          </div>

          {/* Center: Canvas with Page Navigation */}
          <div className="min-w-0 bg-gray-100 p-4 rounded-xl border border-gray-200 flex flex-col items-center space-y-4 min-h-[600px]">
            {currentPageData && (
              <>
                <div className="flex items-center space-x-4">
                  <button onClick={() => setCurrentPage(Math.max(0, currentPage - 1))} disabled={currentPage === 0} aria-label="Previous page" className="p-2 rounded-lg bg-white border border-gray-300 hover:bg-gray-50 disabled:opacity-30">
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <span className="text-sm font-bold text-gray-700">Page {currentPage + 1} of {pages.length}</span>
                  <button onClick={() => setCurrentPage(Math.min(pages.length - 1, currentPage + 1))} disabled={currentPage === pages.length - 1} aria-label="Next page" className="p-2 rounded-lg bg-white border border-gray-300 hover:bg-gray-50 disabled:opacity-30">
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>

                <PageStage
                  width={currentPageData.width}
                  height={currentPageData.height}
                  src={currentPageData.url}
                  label={`Page ${currentPage + 1}`}
                  style={{ cursor: "crosshair", touchAction: "none" }}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={cancelDrawing}
                >
                  {currentPageRedactions.map((r) => (
                    <div key={r.id} data-redaction className="absolute pointer-events-none outline-2 outline-red-500/50" style={{ left: r.x, top: r.y, width: r.width, height: r.height, backgroundColor: r.color }} />
                  ))}
                  {currentBox && <div className="absolute outline-2 outline-red-500 pointer-events-none" style={{ left: currentBox.x, top: currentBox.y, width: currentBox.width, height: currentBox.height, backgroundColor: redactColor, opacity: 0.6 }} />}
                </PageStage>
              </>
            )}
          </div>

          {/* Right: Actions */}
          <div className="space-y-4">
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-gray-700">Actions</h3>
              <p className="text-xs text-gray-500">{redactions.length} {redactions.length === 1 ? "area" : "areas"} marked on {new Set(redactions.map((r) => r.pageIndex)).size} of {pages.length} pages</p>
              <button
                onClick={handleRedact}
                disabled={isProcessing || redactions.length === 0}
                className="w-full flex items-center justify-center space-x-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-300 text-white font-semibold py-3 px-6 rounded-lg transition-all"
              >
                {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Square className="w-5 h-5" />}
                <span>{isProcessing ? "Removing..." : "Remove marked areas"}</span>
              </button>
              <button onClick={reset} className="w-full text-sm text-indigo-600 hover:underline">Choose another file</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
