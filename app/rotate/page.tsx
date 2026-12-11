"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { PDFDocument, degrees } from "pdf-lib";
import * as pdfjsLib from "pdfjs-dist";
import { Upload, Download, Loader2, RotateCw, RotateCcw, RefreshCw } from "lucide-react";

// Use the same reliable CDN worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

type PageItem = {
  id: number;
  thumbnail: string | null;
  rotation: number; // 0, 90, 180, or 270
};

export default function RotatePDF() {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PageItem[]>([]);
  const [thumbProgress, setThumbProgress] = useState({ current: 0, total: 0 });
  const [isProcessing, setIsProcessing] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  // Generate thumbnails on upload
  const generateThumbnails = async (file: File) => {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const totalPages = pdf.numPages;
    
    setThumbProgress({ current: 0, total: totalPages });
    const newPages: PageItem[] = [];

    for (let i = 1; i <= totalPages; i++) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 0.3 });
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d")!;
      canvas.height = viewport.height;
      canvas.width = viewport.width;

      await page.render({ canvas, canvasContext: context, viewport }).promise;
      const thumbnail = canvas.toDataURL("image/jpeg", 0.6);

      newPages.push({
        id: i,
        thumbnail,
        rotation: 0,
      });

      setThumbProgress({ current: i, total: totalPages });
    }

    setPages(newPages);
  };

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      const pdfFile = acceptedFiles[0];
      setFile(pdfFile);
      setDownloadUrl(null);
      setPages([]);
      await generateThumbnails(pdfFile);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"] },
    maxFiles: 1,
  });

  // Rotate a single page
  const rotatePage = (id: number, direction: "left" | "right") => {
    setPages((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const change = direction === "right" ? 90 : -90;
        let newRotation = p.rotation + change;
        // Keep rotation between 0 and 360
        if (newRotation < 0) newRotation = 270;
        if (newRotation >= 360) newRotation = 0;
        return { ...p, rotation: newRotation };
      })
    );
  };

  // Global controls
  const rotateAll = (direction: "left" | "right") => {
    setPages((prev) =>
      prev.map((p) => {
        const change = direction === "right" ? 90 : -90;
        let newRotation = p.rotation + change;
        if (newRotation < 0) newRotation = 270;
        if (newRotation >= 360) newRotation = 0;
        return { ...p, rotation: newRotation };
      })
    );
  };

  const resetAll = () => {
    setPages((prev) => prev.map((p) => ({ ...p, rotation: 0 })));
  };

  // Save the rotated PDF
  const handleSave = async () => {
    if (!file) return;
    setIsProcessing(true);
    setDownloadUrl(null);

    try {
      const fileBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(fileBuffer);
      const pdfPages = pdfDoc.getPages();

      // Apply rotations
      pages.forEach((pageItem, index) => {
        if (pageItem.rotation !== 0) {
          pdfPages[index].setRotation(degrees(pageItem.rotation));
        }
      });

      const pdfBytes = await pdfDoc.save();
const blob = new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setDownloadUrl(url);
    } catch (error) {
      console.error("Error rotating PDF:", error);
      alert("Failed to rotate PDF.");
    } finally {
      setIsProcessing(false);
    }
  };

  const hasChanges = pages.some((p) => p.rotation !== 0);

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold text-center text-gray-800">Rotate PDF</h1>
      <p className="text-center text-gray-500">
        Rotate specific pages or your entire PDF permanently.
      </p>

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
        </div>
      )}

      {/* Thumbnail Generation Progress */}
      {thumbProgress.total > 0 && pages.length < thumbProgress.total && (
        <div className="text-center space-y-2">
          <p className="text-sm text-gray-600">Loading pages... {thumbProgress.current} / {thumbProgress.total}</p>
          <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden max-w-md mx-auto">
            <div className="bg-blue-500 h-2 rounded-full transition-all" style={{ width: `${(thumbProgress.current / thumbProgress.total) * 100}%` }} />
          </div>
        </div>
      )}

      {/* Controls Toolbar */}
      {pages.length > 0 && (
        <div className="flex flex-wrap justify-between items-center bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
          <p className="text-sm font-medium text-gray-700">
            {pages.length} pages loaded
          </p>
          <div className="flex space-x-2 mt-2 sm:mt-0">
            <button 
              onClick={() => rotateAll("left")} 
              className="flex items-center space-x-1 text-sm text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-3 py-2 rounded-lg transition-colors"
            >
              <RotateCcw className="w-4 h-4" /> <span>Rotate All Left</span>
            </button>
            <button 
              onClick={() => rotateAll("right")} 
              className="flex items-center space-x-1 text-sm text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-3 py-2 rounded-lg transition-colors"
            >
              <RotateCw className="w-4 h-4" /> <span>Rotate All Right</span>
            </button>
            {hasChanges && (
              <button 
                onClick={resetAll} 
                className="flex items-center space-x-1 text-sm text-red-600 hover:text-red-800 bg-red-50 hover:bg-red-100 px-3 py-2 rounded-lg transition-colors"
              >
                <RefreshCw className="w-4 h-4" /> <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Pages Grid */}
      {pages.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {pages.map((page) => (
            <div key={page.id} className="bg-white border border-gray-200 rounded-xl p-3 shadow-sm flex flex-col items-center space-y-3">
              <p className="text-xs font-bold text-gray-500 w-full text-center">Page {page.id}</p>
              
              {/* Thumbnail Container */}
              <div className="w-full aspect-[3/4] bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden border border-gray-100">
                {page.thumbnail ? (
                  <img 
                    src={page.thumbnail} 
                    alt={`Page ${page.id}`} 
                    className="max-w-full max-h-full object-contain transition-transform duration-300 ease-in-out"
                    style={{ transform: `rotate(${page.rotation}deg)` }}
                  />
                ) : (
                  <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
                )}
              </div>

              {/* Rotation Buttons */}
              <div className="flex space-x-2 w-full">
                <button 
                  onClick={() => rotatePage(page.id, "left")}
                  className="flex-1 flex justify-center items-center py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 transition-colors"
                  title="Rotate Left"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => rotatePage(page.id, "right")}
                  className="flex-1 flex justify-center items-center py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 transition-colors"
                  title="Rotate Right"
                >
                  <RotateCw className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-col items-center space-y-4 pt-4">
        {!downloadUrl ? (
          <button
            onClick={handleSave}
            disabled={!hasChanges || isProcessing}
            className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-semibold py-3 px-8 rounded-lg transition-all shadow-md hover:shadow-lg"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <RotateCw className="w-5 h-5" />
                <span>Apply Rotation</span>
              </>
            )}
          </button>
        ) : (
          <a
            href={downloadUrl}
            download="rotated-document.pdf"
            className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-8 rounded-lg transition-all shadow-md hover:shadow-lg"
          >
            <Download className="w-5 h-5" />
            <span>Download Rotated PDF</span>
          </a>
        )}
      </div>
    </div>
  );
}