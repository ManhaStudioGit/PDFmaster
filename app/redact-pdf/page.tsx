"use client";

import { useState, useCallback, useRef } from "react";
import { useDropzone } from "react-dropzone";
import { PDFDocument } from "pdf-lib";
import * as pdfjsLib from "pdfjs-dist";
import { Upload, Download, Loader2, CheckCircle2, Square, Trash2, AlertTriangle, ChevronLeft, ChevronRight, Palette } from "lucide-react";
import { useUsage } from "../components/UsageProvider";

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

type RedactionBox = {
  id: string;
  pageIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string; // NEW: Store the color for each box
};

type PageData = {
  index: number;
  width: number;
  height: number;
  preview: string;
};

export default function RedactPDF() {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PageData[]>([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [redactions, setRedactions] = useState<RedactionBox[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentBox, setCurrentBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  
  // NEW: State for the selected color
  const [redactColor, setRedactColor] = useState("#000000");
  
  const { enforce, consume } = useUsage();
  const containerRef = useRef<HTMLDivElement>(null);

  const loadAllPages = async (pdfFile: File) => {
    const arrayBuffer = await pdfFile.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const newPages: PageData[] = [];

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 1.0 });
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d")!;
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvas, canvasContext: ctx, viewport }).promise;
      newPages.push({
        index: i - 1,
        width: viewport.width,
        height: viewport.height,
        preview: canvas.toDataURL("image/png"),
      });
    }
    setPages(newPages);
  };

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
      setDownloadUrl(null);
      setRedactions([]);
      setCurrentPage(0);
      try { await loadAllPages(acceptedFiles[0]); } catch (e) { console.error(e); }
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { "application/pdf": [".pdf"] }, maxFiles: 1,
  });

  const currentPageData = pages[currentPage];
  const currentPageRedactions = redactions.filter((r) => r.pageIndex === currentPage);

  const getCoords = (e: React.MouseEvent) => {
    if (!containerRef.current) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    const coords = getCoords(e);
    setIsDrawing(true);
    setCurrentBox({ x: coords.x, y: coords.y, w: 0, h: 0 });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDrawing || !currentBox) return;
    const coords = getCoords(e);
    setCurrentBox({
      x: Math.min(currentBox.x, coords.x),
      y: Math.min(currentBox.y, coords.y),
      w: Math.abs(coords.x - currentBox.x),
      h: Math.abs(coords.y - currentBox.y),
    });
  };

  const handleMouseUp = () => {
    if (!isDrawing || !currentBox) return;
    if (currentBox.w > 10 && currentBox.h > 10) {
      setRedactions((prev) => [...prev, {
        id: Date.now().toString(),
        pageIndex: currentPage,
        x: currentBox.x, y: currentBox.y,
        width: currentBox.w, height: currentBox.h,
        color: redactColor, // NEW: Save the chosen color to the box
      }]);
    }
    setIsDrawing(false);
    setCurrentBox(null);
  };

  const removeRedaction = (id: string) => {
    setRedactions((prev) => prev.filter((r) => r.id !== id));
  };

  const handleRedact = async () => {
    if (!file || redactions.length === 0) return;
    if (!enforce(1)) return;

    setIsProcessing(true);
    setDownloadUrl(null);

    try {
      const fileBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: fileBuffer }).promise;
      const newPdfDoc = await PDFDocument.create();

      for (let i = 0; i < pages.length; i++) {
        const pageData = pages[i];
        const pdfPage = await pdf.getPage(i + 1);
        
        const scale = 2.0;
        const viewport = pdfPage.getViewport({ scale });
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d")!;
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await pdfPage.render({ canvas, canvasContext: ctx, viewport }).promise;

        // NEW: Burn boxes using their specific saved colors
        const pageRedactions = redactions.filter((r) => r.pageIndex === i);
        for (const box of pageRedactions) {
          ctx.fillStyle = box.color;
          ctx.fillRect(box.x * scale, box.y * scale, box.width * scale, box.height * scale);
        }

        const imgData = canvas.toDataURL("image/jpeg", 0.95);
        const imgBytes = Uint8Array.from(atob(imgData.split(",")[1]), (c) => c.charCodeAt(0));
        const img = await newPdfDoc.embedJpg(imgBytes);

        const newPage = newPdfDoc.addPage([pageData.width, pageData.height]);
        newPage.drawImage(img, { x: 0, y: 0, width: pageData.width, height: pageData.height });
      }

      const pdfBytes = await newPdfDoc.save();
      setDownloadUrl(URL.createObjectURL(new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" })));
      consume(1);
    } catch (error) {
      console.error("Redaction error:", error);
      alert("Failed to redact PDF.");
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setFile(null); setDownloadUrl(null); setRedactions([]); setPages([]); setCurrentPage(0);
  };

  if (downloadUrl) {
    return (
      <div className="max-w-md mx-auto p-6 mt-10">
        <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm text-center space-y-4">
          <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800">Data Permanently Destroyed!</h2>
          <p className="text-sm text-gray-500">All pages have been flattened into images. Original text cannot be recovered.</p>
          <div className="flex flex-col space-y-3 pt-2">
            <a href={downloadUrl} download={`redacted-${file?.name || "document.pdf"}`} className="flex items-center justify-center space-x-2 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-lg">
              <Download className="w-5 h-5" /><span>Download Sanitized PDF</span>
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
        <h1 className="text-3xl font-bold text-gray-800">True PDF Redactor</h1>
        <p className="text-gray-500 max-w-2xl mx-auto">
          Unlike other tools that just "hide" text, this tool <strong>permanently destroys</strong> sensitive data by flattening pages into images.
        </p>
      </div>

      {!file && (
        <div {...getRootProps()} className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors max-w-3xl mx-auto ${isDragActive ? "border-indigo-500 bg-indigo-50" : "border-gray-300 hover:border-indigo-400"}`}>
          <input {...getInputProps()} />
          <Upload className="w-10 h-10 mx-auto text-gray-400 mb-2" />
          <p className="text-base font-medium text-gray-700">{isDragActive ? "Drop PDF here..." : "Drag & drop a PDF here"}</p>
        </div>
      )}

      {file && (
        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr_300px] gap-4 w-full">
          {/* Left: Redaction List & Color Picker */}
          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-4 h-fit">
            <h3 className="text-sm font-bold text-gray-700 flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 text-red-500" />
              <span>Redactions ({redactions.length})</span>
            </h3>
            
            {/* NEW: Color Picker Section */}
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
                      className={`w-6 h-6 rounded border border-gray-300 ${redactColor === c ? 'ring-2 ring-indigo-500 ring-offset-1' : ''}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {currentPageRedactions.map((r, idx) => (
                <div key={r.id} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 rounded border border-gray-300" style={{ backgroundColor: r.color }}></div>
                    <span className="text-xs font-medium text-gray-600">Area {idx + 1}</span>
                  </div>
                  <button onClick={() => removeRedaction(r.id)} className="text-red-500 hover:text-red-700">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {currentPageRedactions.length === 0 && <p className="text-xs text-gray-400 italic">Draw boxes on this page to redact.</p>}
            </div>
          </div>

          {/* Center: Canvas with Page Navigation */}
          <div className="bg-gray-100 p-4 rounded-xl border border-gray-200 flex flex-col items-center space-y-4 min-h-[600px]">
            {currentPageData && (
              <>
                <div className="flex items-center space-x-4">
                  <button onClick={() => setCurrentPage(Math.max(0, currentPage - 1))} disabled={currentPage === 0} className="p-2 rounded-lg bg-white border border-gray-300 hover:bg-gray-50 disabled:opacity-30">
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <span className="text-sm font-bold text-gray-700">Page {currentPage + 1} of {pages.length}</span>
                  <button onClick={() => setCurrentPage(Math.min(pages.length - 1, currentPage + 1))} disabled={currentPage === pages.length - 1} className="p-2 rounded-lg bg-white border border-gray-300 hover:bg-gray-50 disabled:opacity-30">
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>

                <div ref={containerRef} className="relative bg-white shadow-lg select-none" style={{ width: currentPageData.width, height: currentPageData.height, cursor: "crosshair" }}>
                  <img src={currentPageData.preview} alt={`Page ${currentPage + 1}`} className="absolute top-0 left-0 w-full h-full pointer-events-none" draggable={false} />
                  <div className="absolute top-0 left-0 w-full h-full pointer-events-auto"
                    onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp} />
                  
                  {/* Render existing redactions with their specific colors */}
                  {currentPageRedactions.map((r) => (
                    <div key={r.id} className="absolute pointer-events-none border-2 border-red-500/50" style={{ left: r.x, top: r.y, width: r.width, height: r.height, backgroundColor: r.color }} />
                  ))}
                  {/* Render current drawing box with the selected color */}
                  {currentBox && <div className="absolute border-2 border-red-500 pointer-events-none" style={{ left: currentBox.x, top: currentBox.y, width: currentBox.w, height: currentBox.h, backgroundColor: redactColor, opacity: 0.6 }} />}
                </div>
              </>
            )}
          </div>

          {/* Right: Actions */}
          <div className="space-y-4">
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-gray-700">Actions</h3>
              <p className="text-xs text-gray-500">Total redactions: {redactions.length} across {pages.length} page(s)</p>
              <button
                onClick={handleRedact}
                disabled={isProcessing || redactions.length === 0}
                className="w-full flex items-center justify-center space-x-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-300 text-white font-semibold py-3 px-6 rounded-lg transition-all"
              >
                {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Square className="w-5 h-5" />}
                <span>{isProcessing ? "Destroying Data..." : "Apply True Redaction"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}