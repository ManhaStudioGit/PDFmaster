"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { PDFDocument } from "pdf-lib";
import { Upload, Download, Loader2, CheckCircle2, Zap, Settings, Maximize, Minimize } from "lucide-react";
import ErrorNotice from "../components/ErrorNotice";
import { canvasToBytes, pdfBlob } from "../lib/browser";
import { NOT_A_PDF, SAVE_FAILED, describeError } from "../lib/pdfErrors";
import { openPdf, renderPage } from "../lib/pdfjs";
import { useDownload } from "../lib/useDownload";
import { useHandedFiles } from "../lib/handedFiles";

type CompressionLevel = "recommended" | "standard" | "max";

export default function CompressPDF() {
  const [file, setFile] = useState<File | null>(null);
  const [level, setLevel] = useState<CompressionLevel>("recommended");
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [downloadUrl, setDownload] = useDownload();
  const [originalSize, setOriginalSize] = useState(0);
  const [compressedSize, setCompressedSize] = useState(0);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
      setOriginalSize(acceptedFiles[0].size);
      setError(null);
      setDownload(null);
      setCompressedSize(0);
      setProgress(0);
    }
  }, [setDownload]);

  useHandedFiles(onDrop);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    onDropRejected: () => setError(NOT_A_PDF),
    accept: { "application/pdf": [".pdf"] },
    maxFiles: 1,
  });

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const handleCompress = async () => {
    if (!file) return;
    setIsProcessing(true);
    setProgress(0);
    setError(null);
    setDownload(null);
    setCompressedSize(0);

    // Define settings for each level
    // Scale: Resolution of the rendered page. Quality: JPEG compression (0.1 to 1.0)
    const settings = {
      recommended: { scale: 1.5, quality: 0.8 }, // Good balance
      standard: { scale: 1.0, quality: 0.6 },    // Noticeable reduction
      max: { scale: 0.7, quality: 0.4 },         // Maximum compression, lower quality
    };

    const { scale, quality } = settings[level];

    try {
      const pdf = await openPdf(file);
      const newPdfDoc = await PDFDocument.create();
      try {
        for (let i = 1; i <= pdf.numPages; i++) {
          const { width, height, canvas } = await renderPage(pdf, i, scale);
          const image = await newPdfDoc.embedJpg(await canvasToBytes(canvas, "image/jpeg", quality));
          // The picture gets smaller, but the page keeps its original size
          newPdfDoc.addPage([width, height]).drawImage(image, { x: 0, y: 0, width, height });
          setProgress(Math.round((i / pdf.numPages) * 100));
        }
      } finally {
        await pdf.loadingTask.destroy();
      }

      const pdfBytes = await newPdfDoc.save();
      setCompressedSize(pdfBytes.length);
      // A larger file is never offered as the result
      if (pdfBytes.length < file.size) setDownload(pdfBlob(pdfBytes));
    } catch (err) {
      setError(describeError(err, SAVE_FAILED));
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setFile(null);
    setError(null);
    setDownload(null);
    setOriginalSize(0);
    setCompressedSize(0);
    setProgress(0);
  };

  const reduction = originalSize > 0
    ? Math.round(((originalSize - compressedSize) / originalSize) * 100)
    : 0;
  const notSmaller = compressedSize > 0 && !downloadUrl;

  // Success Screen
  if (downloadUrl) {
    return (
      <div className="max-w-md mx-auto p-6 mt-10">
        <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm text-center space-y-4">
          <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800">Your PDF is smaller</h2>
          <div className="bg-gray-50 p-4 rounded-lg space-y-2 text-left">
            <div className="flex justify-between text-sm"><span className="text-gray-500">Original:</span><span className="font-medium">{formatBytes(originalSize)}</span></div>
            <div className="flex justify-between text-sm"><span className="text-gray-500">Compressed:</span><span className="font-medium text-green-600">{formatBytes(compressedSize)}</span></div>
            <div className="flex justify-between text-sm border-t pt-2 mt-2"><span className="text-gray-500">Reduced by:</span><span className="font-bold text-indigo-600">{reduction < 1 ? "Less than 1" : reduction}%</span></div>
          </div>
          <p className="text-sm text-gray-500">Pages are now pictures, so their text can&apos;t be selected or searched. Keep your original too.</p>
          <div className="flex flex-col space-y-3 pt-2">
            <a href={downloadUrl} download={`compressed-${file?.name || "document.pdf"}`}
               className="flex items-center justify-center space-x-2 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-lg transition-all shadow-md">
              <Download className="w-5 h-5" /><span>Download Compressed PDF</span>
            </a>
            <button onClick={reset} className="flex items-center justify-center space-x-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 px-6 rounded-lg transition-all">
              <Upload className="w-5 h-5" /><span>Compress Another</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Main UI
  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold text-center text-gray-800">Compress PDF</h1>
      <p className="text-center text-gray-500">Turns each page into a smaller picture. Works best for scans and photos.</p>
      <ErrorNotice message={error} onReset={file ? reset : undefined} />

      {!file && (
        <div {...getRootProps()} className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${isDragActive ? "border-indigo-500 bg-indigo-50" : "border-gray-300 hover:border-indigo-400"}`}>
          <input {...getInputProps()} />
          <Upload className="w-10 h-10 mx-auto text-gray-400 mb-2" />
          <p className="text-base font-medium text-gray-700">{isDragActive ? "Drop PDF here..." : "Drag & drop a PDF here, or click to select"}</p>
        </div>
      )}

      {file && (
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-6">
          <div className="flex items-center justify-center space-x-2 text-gray-700 bg-gray-50 p-3 rounded-lg">
            <span className="font-medium truncate">{file.name}</span>
            <span className="text-sm text-gray-500">({formatBytes(file.size)})</span>
          </div>

          {/* Compression Levels */}
          <div className="space-y-3">
            <label className="text-sm font-bold text-gray-700">Select Compression Level:</label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <button 
                onClick={() => { setLevel("recommended"); setCompressedSize(0); }}
                className={`p-4 rounded-lg border-2 text-left transition-all ${level === "recommended" ? "border-indigo-500 bg-indigo-50" : "border-gray-200 hover:border-gray-300"}`}
              >
                <div className="flex items-center space-x-2 mb-1">
                  <Zap className={`w-4 h-4 ${level === "recommended" ? "text-indigo-600" : "text-gray-400"}`} />
                  <span className={`font-bold ${level === "recommended" ? "text-indigo-700" : "text-gray-700"}`}>Recommended</span>
                </div>
                <p className="text-xs text-gray-500">Sharpest pages.</p>
              </button>

              <button 
                onClick={() => { setLevel("standard"); setCompressedSize(0); }}
                className={`p-4 rounded-lg border-2 text-left transition-all ${level === "standard" ? "border-indigo-500 bg-indigo-50" : "border-gray-200 hover:border-gray-300"}`}
              >
                <div className="flex items-center space-x-2 mb-1">
                  <Settings className={`w-4 h-4 ${level === "standard" ? "text-indigo-600" : "text-gray-400"}`} />
                  <span className={`font-bold ${level === "standard" ? "text-indigo-700" : "text-gray-700"}`}>Standard</span>
                </div>
                <p className="text-xs text-gray-500">Smaller file, softer pages.</p>
              </button>

              <button 
                onClick={() => { setLevel("max"); setCompressedSize(0); }}
                className={`p-4 rounded-lg border-2 text-left transition-all ${level === "max" ? "border-indigo-500 bg-indigo-50" : "border-gray-200 hover:border-gray-300"}`}
              >
                <div className="flex items-center space-x-2 mb-1">
                  <Maximize className={`w-4 h-4 ${level === "max" ? "text-indigo-600" : "text-gray-400"}`} />
                  <span className={`font-bold ${level === "max" ? "text-indigo-700" : "text-gray-700"}`}>Maximum</span>
                </div>
                <p className="text-xs text-gray-500">Smallest file. Small text may be hard to read.</p>
              </button>
            </div>
          </div>

          <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3">
            Text in the new file can&apos;t be selected or searched, and links stop working. Your original file is not changed.
          </p>

          {notSmaller && (
            <p role="status" className="text-sm text-gray-700 bg-gray-50 border border-gray-200 rounded-lg p-3">
              This setting would make the file larger ({formatBytes(originalSize)} to {formatBytes(compressedSize)}), so nothing was changed.
              {level === "max" ? " Your original is already the best version." : " Try a stronger setting, or keep your original."}
            </p>
          )}

          {isProcessing && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm text-gray-600"><span>Compressing...</span><span>{progress}%</span></div>
              <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden"><div className="bg-indigo-600 h-3 rounded-full transition-all duration-300" style={{ width: `${progress}%` }} /></div>
            </div>
          )}

          <div className="flex justify-center pt-2">
            <button onClick={handleCompress} disabled={isProcessing}
              className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white font-semibold py-3 px-8 rounded-lg transition-all shadow-md">
              {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Minimize className="w-5 h-5" />}
              <span>{isProcessing ? "Compressing..." : "Compress PDF"}</span>
            </button>
          </div>
          <div className="text-center">
            <button onClick={reset} className="text-sm text-indigo-600 hover:underline">Choose another file</button>
          </div>
        </div>
      )}
    </div>
  );
}
