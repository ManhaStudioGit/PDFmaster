"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, Download, Loader2, Droplets, Type, Move } from "lucide-react";
import ErrorNotice from "../components/ErrorNotice";
import PageStage from "../components/PageStage";
import { loadForSaving, pdfBlob, rasterizeText } from "../lib/browser";
import { NOT_A_PDF, SAVE_FAILED, describeError } from "../lib/pdfErrors";
import { openPdf, renderPage, type PagePreview } from "../lib/pdfjs";
import { WATERMARK_COLOR, addWatermark } from "../lib/pdf/stamps.ts";
import { LINE_HEIGHT } from "../lib/pdf/text.ts";
import { useDownload } from "../lib/useDownload";
import { useStampPosition } from "../lib/useStampPosition";
import { useHandedFiles } from "../lib/handedFiles";


export default function WatermarkPDF() {
  const [file, setFile] = useState<File | null>(null);
  const [watermarkText, setWatermarkText] = useState("CONFIDENTIAL");
  const [fontSize, setFontSize] = useState(50);
  const [opacity, setOpacity] = useState(0.3);
  const [rotation, setRotation] = useState(-45);

  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloadUrl, setDownload] = useDownload();
  const [preview, setPreview] = useState<PagePreview | null>(null);
  const { center, setCenter, handlers } = useStampPosition({ x: 0.5, y: 0.5 });

  const reset = useCallback(() => {
    setFile(null);
    setPreview(null);
    setDownload(null);
  }, [setDownload]);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;
    const pdfFile = acceptedFiles[0];
    reset();
    setError(null);
    setFile(pdfFile);
    setCenter({ x: 0.5, y: 0.5 });
    try {
      const pdf = await openPdf(pdfFile, { forEditing: true });
      try {
        const { width, height, canvas } = await renderPage(pdf, 1, 1);
        setPreview({ width, height, url: canvas.toDataURL("image/png") });
      } finally {
        await pdf.loadingTask.destroy();
      }
    } catch (err) {
      reset();
      setError(describeError(err, "This PDF couldn't be opened. Try another copy of the file."));
    }
  }, [reset, setCenter]);

  useHandedFiles(onDrop);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    onDropRejected: () => setError(NOT_A_PDF),
    accept: { "application/pdf": [".pdf"] },
    maxFiles: 1,
  });

  const handleWatermark = async () => {
    if (!file || !watermarkText.trim()) return;
    setIsProcessing(true);
    setError(null);
    setDownload(null);
    try {
      const source = await loadForSaving(file);
      setDownload(pdfBlob(await addWatermark(source, {
        text: watermarkText,
        size: fontSize,
        opacity,
        radians: (rotation * Math.PI) / 180,
        center,
      }, rasterizeText)));
    } catch (err) {
      setError(describeError(err, SAVE_FAILED));
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold text-center text-gray-800">Watermark PDF</h1>
      <p className="text-center text-gray-500">Drag the watermark to position it. It is added to every page.</p>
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
          {/* Preview */}
          <div className="lg:col-span-2 min-w-0 bg-gray-100 p-4 rounded-xl border border-gray-200 flex justify-center overflow-auto min-h-[400px]">
            {preview ? (
              <PageStage width={preview.width} height={preview.height} src={preview.url} label="First page" style={{ overflow: "hidden" }}>
                <div
                  {...handlers}
                  role="button"
                  tabIndex={0}
                  aria-label="Watermark. Drag it, or use the arrow keys, to move it."
                  className="absolute cursor-grab active:cursor-grabbing touch-none select-none outline-dashed outline-1 outline-transparent hover:outline-indigo-500 focus:outline-indigo-500"
                  style={{
                    left: `${center.x * 100}%`,
                    top: `${center.y * 100}%`,
                    transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
                    opacity,
                    color: WATERMARK_COLOR,
                    font: `bold ${fontSize}px/${LINE_HEIGHT} Helvetica, Arial, sans-serif`,
                    whiteSpace: "nowrap",
                  }}
                >
                  {watermarkText || "Watermark"}
                  <Move className="w-3 h-3 absolute left-full top-1/2" />
                </div>
              </PageStage>
            ) : (
              <Loader2 className="w-8 h-8 animate-spin text-gray-400 self-center" aria-label="Opening your PDF" />
            )}
          </div>

          {/* Settings */}
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-5 h-fit">
            <h3 className="font-bold text-gray-800 flex items-center space-x-2">
              <Droplets className="w-5 h-5 text-indigo-600" />
              <span>Watermark Settings</span>
            </h3>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700 flex items-center space-x-2">
                <Type className="w-4 h-4" /> <span>Text</span>
              </label>
              <input
                type="text"
                value={watermarkText}
                onChange={(e) => setWatermarkText(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Size: {fontSize}px</label>
              <input type="range" min="20" max="150" value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-full accent-indigo-600" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Opacity: {Math.round(opacity * 100)}%</label>
              <input type="range" min="0.1" max="1" step="0.1" value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="w-full accent-indigo-600" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Rotation: {rotation}°</label>
              <input type="range" min="-90" max="90" value={rotation} onChange={(e) => setRotation(Number(e.target.value))} className="w-full accent-indigo-600" />
            </div>

            <button
              onClick={handleWatermark}
              disabled={isProcessing || !preview || !watermarkText.trim()}
              className="w-full flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white font-semibold py-3 rounded-lg transition-all shadow-md mt-4"
            >
              {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
              <span>{isProcessing ? "Processing..." : "Apply Watermark"}</span>
            </button>
            <button onClick={reset} className="w-full text-sm text-indigo-600 hover:underline">Choose another file</button>
          </div>
        </div>
      )}

      {downloadUrl && (
        <div className="bg-white p-8 rounded-xl border border-gray-200 shadow-sm text-center space-y-4 max-w-md mx-auto">
          <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
            <Droplets className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-xl font-bold text-gray-800">Watermark Added!</h2>
          <a href={downloadUrl} download={`watermarked-${file?.name || "document.pdf"}`} className="block w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-lg transition-all">
            Download PDF
          </a>
          <button onClick={reset} className="text-sm text-indigo-600 hover:underline">Start Over</button>
        </div>
      )}
    </div>
  );
}
