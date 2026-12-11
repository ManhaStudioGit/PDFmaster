"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { useDropzone } from "react-dropzone";
import { PDFDocument, StandardFonts, rgb, degrees } from "pdf-lib";
import * as pdfjsLib from "pdfjs-dist";
import { Upload, Download, Loader2, Droplets, Type, Move } from "lucide-react";

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

export default function WatermarkPDF() {
  const [file, setFile] = useState<File | null>(null);
  const [watermarkText, setWatermarkText] = useState("CONFIDENTIAL");
  const [fontSize, setFontSize] = useState(50);
  const [opacity, setOpacity] = useState(0.3);
  const [rotation, setRotation] = useState(-45);

  const [isProcessing, setIsProcessing] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  // Preview state
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [watermarkPos, setWatermarkPos] = useState({ x: 0, y: 0 });

  // Drag state
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const posStart = useRef({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  // Render page 1 to an offscreen canvas -> data URL
  const renderPreview = async (pdfFile: File) => {
    const arrayBuffer = await pdfFile.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const page = await pdf.getPage(1);
    const viewport = page.getViewport({ scale: 1.0 }); // 1 CSS px = 1 PDF point
    setCanvasSize({ width: viewport.width, height: viewport.height });

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d")!;
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    setPreviewImage(canvas.toDataURL("image/png"));

    // Center the watermark initially
    setWatermarkPos({ x: viewport.width / 2 - 100, y: viewport.height / 2 - 20 });
  };

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      const pdfFile = acceptedFiles[0];
      setFile(pdfFile);
      setDownloadUrl(null);
      setPreviewImage(null);
      try {
        await renderPreview(pdfFile);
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

  // --- Dragging ---
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY };
    posStart.current = { ...watermarkPos };
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging || !containerRef.current) return;
      const dx = e.clientX - dragStart.current.x;
      const dy = e.clientY - dragStart.current.y;
      let newX = posStart.current.x + dx;
      let newY = posStart.current.y + dy;
      const container = containerRef.current;
      const maxX = container.offsetWidth - 150;
      const maxY = container.offsetHeight - 30;
      newX = Math.max(0, Math.min(newX, maxX));
      newY = Math.max(0, Math.min(newY, maxY));
      setWatermarkPos({ x: newX, y: newY });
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

  // --- Save ---
  const handleWatermark = async () => {
    if (!file || !watermarkText) return;
    setIsProcessing(true);
    setDownloadUrl(null);
    try {
      const fileBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(fileBuffer);
      const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const pages = pdfDoc.getPages();
      const grayValue = 1 - opacity * 0.8;
      const textColor = rgb(grayValue, grayValue, grayValue);
      const textHeight = font.heightAtSize(fontSize);
      const scale = 1.0;
      for (const page of pages) {
        const { height: pageHeight } = page.getSize();
        const pdfX = watermarkPos.x / scale;
        const pdfY = pageHeight - watermarkPos.y / scale - textHeight;
        page.drawText(watermarkText, {
          x: pdfX,
          y: pdfY,
          size: fontSize,
          font,
          color: textColor,
          rotate: degrees(rotation),
        });
      }
      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" });
      setDownloadUrl(URL.createObjectURL(blob));
    } catch (error) {
      console.error("Error adding watermark:", error);
      alert("Failed to add watermark.");
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setFile(null);
    setDownloadUrl(null);
    setPreviewImage(null);
  };

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold text-center text-gray-800">Watermark PDF</h1>
      <p className="text-center text-gray-500">Drag the watermark to position it perfectly on your PDF.</p>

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
          <div className="lg:col-span-2 bg-gray-100 p-4 rounded-xl border border-gray-200 flex justify-center overflow-auto min-h-[400px]">
            <div
              ref={containerRef}
              className="relative bg-white shadow-lg"
              style={{ width: canvasSize.width, height: canvasSize.height }}
            >
              {previewImage && (
                <img
                  src={previewImage}
                  alt="PDF page preview"
                  className="absolute top-0 left-0 w-full h-full object-contain pointer-events-none select-none"
                  draggable={false}
                />
              )}

              {/* Draggable watermark overlay */}
              <div
                onMouseDown={handleMouseDown}
                className={`absolute cursor-grab active:cursor-grabbing flex items-center justify-center select-none ${
                  isDragging ? "opacity-80" : ""
                }`}
                style={{
                  left: watermarkPos.x,
                  top: watermarkPos.y,
                  transform: `rotate(${rotation}deg)`,
                  opacity: opacity,
                  color: "#333",
                  fontSize: `${fontSize * 0.5}px`,
                  fontWeight: "bold",
                  fontFamily: "Helvetica, Arial, sans-serif",
                  whiteSpace: "nowrap",
                  border: isDragging ? "1px dashed #6366f1" : "1px dashed transparent",
                  padding: "4px",
                }}
              >
                {watermarkText || "Watermark"}
                <Move className="w-3 h-3 ml-1 opacity-50" />
              </div>
            </div>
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
              disabled={isProcessing || !watermarkText}
              className="w-full flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white font-semibold py-3 rounded-lg transition-all shadow-md mt-4"
            >
              {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
              <span>{isProcessing ? "Processing..." : "Apply Watermark"}</span>
            </button>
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