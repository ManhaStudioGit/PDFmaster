"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { useDropzone } from "react-dropzone";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import * as pdfjsLib from "pdfjs-dist";
import { Upload, Download, Loader2, Hash, Move, Type } from "lucide-react";

// Worker setup
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

export default function AddPageNumbers() {
  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<"number" | "page_x" | "x_of_y">("number");
  const [fontSize, setFontSize] = useState(12);
  const [startPage, setStartPage] = useState(1);
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRendering, setIsRendering] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  
  // Preview State (Array for all pages)
  const [previews, setPreviews] = useState<string[]>([]);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [numberPos, setNumberPos] = useState({ x: 0, y: 0 });

  // Drag state
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const posStart = useRef({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  // Render ALL pages to offscreen canvases
  const renderAllPreviews = async (pdfFile: File) => {
    setIsRendering(true);
    const arrayBuffer = await pdfFile.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const numPages = pdf.numPages;
    const newPreviews: string[] = [];
    let firstPageWidth = 0;
    let firstPageHeight = 0;

    for (let i = 1; i <= numPages; i++) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 1.0 }); // 1 CSS px = 1 PDF point
      
      if (i === 1) {
        firstPageWidth = viewport.width;
        firstPageHeight = viewport.height;
      }

      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d")!;
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvas, canvasContext: ctx, viewport }).promise;
      newPreviews.push(canvas.toDataURL("image/png"));
    }

    setCanvasSize({ width: firstPageWidth, height: firstPageHeight });
    setPreviews(newPreviews);
    setIsRendering(false);

    // Default position: Bottom Center of the first page
    setNumberPos({ x: firstPageWidth / 2 - 10, y: firstPageHeight - 40 });
  };

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      const pdfFile = acceptedFiles[0];
      setFile(pdfFile);
      setDownloadUrl(null);
      setPreviews([]);
      try {
        await renderAllPreviews(pdfFile);
      } catch (error) {
        console.error("Preview error:", error);
      }
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"] },
    maxFiles: 1,
  });

  // --- Dragging Logic (Applies to Page 1, but saves to all) ---
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY };
    posStart.current = { ...numberPos };
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging || !containerRef.current) return;
      const dx = e.clientX - dragStart.current.x;
      const dy = e.clientY - dragStart.current.y;
      let newX = posStart.current.x + dx;
      let newY = posStart.current.y + dy;
      
      const container = containerRef.current;
      // Constrain within the first page bounds
      newX = Math.max(0, Math.min(newX, container.offsetWidth - 20));
      newY = Math.max(0, Math.min(newY, container.offsetHeight - 20));
      
      setNumberPos({ x: newX, y: newY });
    };
    const handleMouseUp = () => setIsDragging(false);
    
    if (isDragging) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "grabbing";
      document.body.style.userSelect = "none";
    } else {
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    }
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging]);

  // --- Save Logic ---
  const handleAddNumbers = async () => {
    if (!file) return;
    setIsProcessing(true);
    setDownloadUrl(null);

    try {
      const fileBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(fileBuffer);
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const pages = pdfDoc.getPages();
      const totalPages = pages.length;
      const textColor = rgb(0.2, 0.2, 0.2); // Dark gray

      for (let i = 0; i < totalPages; i++) {
        const page = pages[i];
        const pageNum = i + 1;
        
        if (pageNum < startPage) continue;

        let text = "";
        if (format === "number") text = `${pageNum}`;
        else if (format === "page_x") text = `Page ${pageNum}`;
        else if (format === "x_of_y") text = `${pageNum} of ${totalPages}`;

        const textWidth = font.widthOfTextAtSize(text, fontSize);
        const textHeight = font.heightAtSize(fontSize);

        // Map DOM coordinates (top-left) to PDF coordinates (bottom-left)
        const pdfX = numberPos.x;
        const pdfY = page.getSize().height - numberPos.y - textHeight;

        page.drawText(text, {
          x: pdfX,
          y: pdfY,
          size: fontSize,
          font,
          color: textColor,
        });
      }

      const pdfBytes = await pdfDoc.save();
const blob = new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" });
      setDownloadUrl(URL.createObjectURL(blob));
    } catch (error) {
      console.error("Error adding page numbers:", error);
      alert("Failed to add page numbers.");
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setFile(null);
    setDownloadUrl(null);
    setPreviews([]);
  };

  const getSampleText = () => {
    if (format === "number") return "1";
    if (format === "page_x") return "Page 1";
    return "1 of 10";
  };

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold text-center text-gray-800">Add Page Numbers</h1>
      <p className="text-center text-gray-500">Drag the number on Page 1. It will apply to all pages.</p>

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
          <div className="lg:col-span-2 bg-gray-100 p-4 rounded-xl border border-gray-200 flex flex-col items-center space-y-6 max-h-[80vh] overflow-y-auto">
            {isRendering && (
              <div className="flex flex-col items-center justify-center py-20 text-gray-500">
                <Loader2 className="w-8 h-8 animate-spin mb-2" />
                <p>Rendering all pages...</p>
              </div>
            )}

            {previews.map((src, index) => (
              <div key={index} className="flex flex-col items-center space-y-2">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                  Page {index + 1}
                </span>
                
                <div
                  ref={index === 0 ? containerRef : null} // Only attach drag ref to Page 1
                  className="relative bg-white shadow-lg"
                  style={{ width: canvasSize.width, height: canvasSize.height }}
                >
                  <img
                    src={src}
                    alt={`Page ${index + 1}`}
                    className="absolute top-0 left-0 w-full h-full object-contain pointer-events-none select-none"
                    draggable={false}
                  />

                  {/* Draggable Overlay (Only on Page 1) */}
                  {index === 0 && (
                    <div
                      onMouseDown={handleMouseDown}
                      className={`absolute cursor-grab active:cursor-grabbing flex items-center justify-center select-none bg-white/80 border border-dashed border-indigo-500 rounded px-2 py-1 ${
                        isDragging ? "opacity-90 border-solid shadow-md" : ""
                      }`}
                      style={{
                        left: numberPos.x,
                        top: numberPos.y,
                        fontSize: `${fontSize}px`,
                        fontWeight: "normal",
                        fontFamily: "Helvetica, Arial, sans-serif",
                        color: "#111",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {getSampleText()}
                      <Move className="w-3 h-3 ml-1 opacity-50" />
                    </div>
                  )}
                </div>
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
                onChange={(e) => setFormat(e.target.value as any)}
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
              <label className="text-sm font-medium text-gray-700">Start at Page</label>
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
              disabled={isProcessing || isRendering}
              className="w-full flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white font-semibold py-3 rounded-lg transition-all shadow-md mt-4"
            >
              {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
              <span>{isProcessing ? "Processing..." : "Add Page Numbers"}</span>
            </button>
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