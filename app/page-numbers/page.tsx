"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, Download, Loader2, Hash, Move, Type } from "lucide-react";
import ErrorNotice from "../components/ErrorNotice";
import LoadingPages from "../components/LoadingPages";
import PageStage from "../components/PageStage";
import { loadForSaving, pdfBlob } from "../lib/browser";
import { NOT_A_PDF, SAVE_FAILED, describeError } from "../lib/pdfErrors";
import { renderPreviews, type PagePreview, type Progress } from "../lib/pdfjs";
import { WATERMARK_COLOR, addPageNumbers, formatPageNumber, type NumberFormat } from "../lib/pdf/stamps.ts";
import { LINE_HEIGHT } from "../lib/pdf/text.ts";
import { useDownload } from "../lib/useDownload";
import { useStampPosition } from "../lib/useStampPosition";
import { useHandedFiles } from "../lib/handedFiles";

const BOTTOM_CENTER = { x: 0.5, y: 0.96 };


export default function AddPageNumbers() {
  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<NumberFormat>("number");
  const [fontSize, setFontSize] = useState(12);
  const [startPage, setStartPage] = useState(1);
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [loading, setLoading] = useState<Progress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloadUrl, setDownload] = useDownload();
  const [previews, setPreviews] = useState<PagePreview[]>([]);
  const { center, setCenter, handlers } = useStampPosition(BOTTOM_CENTER);

  const reset = useCallback(() => {
    setFile(null);
    setPreviews([]);
    setDownload(null);
  }, [setDownload]);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;
    const pdfFile = acceptedFiles[0];
    reset();
    setError(null);
    setFile(pdfFile);
    setCenter(BOTTOM_CENTER);
    setLoading({ current: 0, total: 0 });
    try {
      setPreviews(await renderPreviews(pdfFile, { forEditing: true, onProgress: setLoading }));
    } catch (err) {
      reset();
      setError(describeError(err, "This PDF couldn't be opened. Try another copy of the file."));
    } finally {
      setLoading(null);
    }
  }, [reset, setCenter]);

  useHandedFiles(onDrop);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    onDropRejected: () => setError(NOT_A_PDF),
    accept: { "application/pdf": [".pdf"] },
    maxFiles: 1,
  });

  const handleAddNumbers = async () => {
    if (!file) return;
    setIsProcessing(true);
    setError(null);
    setDownload(null);
    try {
      const source = await loadForSaving(file);
      setDownload(pdfBlob(await addPageNumbers(source, { format, size: fontSize, startPage, center })));
    } catch (err) {
      setError(describeError(err, SAVE_FAILED));
    } finally {
      setIsProcessing(false);
    }
  };

  const numberStyle = {
    left: `${center.x * 100}%`,
    top: `${center.y * 100}%`,
    transform: "translate(-50%, -50%)",
    font: `${fontSize}px/${LINE_HEIGHT} Helvetica, Arial, sans-serif`,
    color: WATERMARK_COLOR,
    whiteSpace: "nowrap" as const,
  };

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold text-center text-gray-800">Add Page Numbers</h1>
      <p className="text-center text-gray-500">Drag the number to where you want it. The same position is used on every page.</p>
      <ErrorNotice message={error} />

      {!file && (
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${
            isDragActive ? "border-indigo-500 bg-indigo-50" : "border-gray-300 hover:border-indigo-400"
          }`}
        >
          <input {...getInputProps()} />
          <Upload className="w-10 h-10 mx-auto text-gray-400 mb-2" />
          <p className="text-base font-medium text-gray-700">
            {isDragActive ? "Drop PDF here..." : "Drag & drop a PDF here, or click to select"}
          </p>
        </div>
      )}

      {file && !downloadUrl && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left: Scrollable Preview of ALL Pages */}
          <div className="lg:col-span-2 min-w-0 bg-gray-100 p-4 rounded-xl border border-gray-200 flex flex-col items-center space-y-6 max-h-[80vh] overflow-y-auto">
            <LoadingPages progress={loading} />

            {previews.map((page, index) => (
              <div key={index} className="flex flex-col items-center space-y-2 w-full">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                  Page {index + 1}
                </span>
                <PageStage width={page.width} height={page.height} src={page.url} label={`Page ${index + 1}`}>
                  {index + 1 >= startPage && (
                    <div
                      {...handlers}
                      role="button"
                      tabIndex={0}
                      aria-label="Page number. Drag it, or use the arrow keys, to move it."
                      className="absolute cursor-grab active:cursor-grabbing touch-none select-none outline-dashed outline-1 outline-offset-4 outline-indigo-500"
                      style={numberStyle}
                    >
                      {formatPageNumber(format, index + 1, previews.length)}
                      <Move className="w-3 h-3 absolute left-full top-1/2 -translate-y-1/2 ml-2 opacity-50" />
                    </div>
                  )}
                </PageStage>
              </div>
            ))}
          </div>

          {/* Right: Settings Panel */}
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-5 h-fit lg:sticky lg:top-24">
            <h3 className="font-bold text-gray-800 flex items-center space-x-2">
              <Hash className="w-5 h-5 text-indigo-600" />
              <span>Number Settings</span>
            </h3>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700 flex items-center space-x-2">
                <Type className="w-4 h-4" /> <span>Format</span>
              </label>
              <select 
                value={format} 
                onChange={(e) => setFormat(e.target.value as NumberFormat)}
                className="w-full p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500"
              >
                <option value="number">1, 2, 3...</option>
                <option value="page_x">Page 1, Page 2...</option>
                <option value="x_of_y">1 of 10, 2 of 10...</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Font Size: {fontSize}px</label>
              <input type="range" min="8" max="36" value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-full accent-indigo-600" />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">First page to number</label>
              <input 
                type="number" 
                min="1" 
                value={startPage} 
                onChange={(e) => setStartPage(Number(e.target.value))}
                className="w-full p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <button
              onClick={handleAddNumbers}
              disabled={isProcessing || previews.length === 0}
              className="w-full flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white font-semibold py-3 rounded-lg transition-all shadow-md mt-4"
            >
              {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
              <span>{isProcessing ? "Processing..." : "Add Page Numbers"}</span>
            </button>
            <button onClick={reset} className="w-full text-sm text-indigo-600 hover:underline">Choose another file</button>
          </div>
        </div>
      )}

      {downloadUrl && (
        <div className="bg-white p-8 rounded-xl border border-gray-200 shadow-sm text-center space-y-4 max-w-md mx-auto">
          <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
            <Hash className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-xl font-bold text-gray-800">Page Numbers Added!</h2>
          <a href={downloadUrl} download={`numbered-${file?.name || "document.pdf"}`} className="block w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-lg transition-all">
            Download PDF
          </a>
          <button onClick={reset} className="text-sm text-indigo-600 hover:underline">Start Over</button>
        </div>
      )}
    </div>
  );
}
