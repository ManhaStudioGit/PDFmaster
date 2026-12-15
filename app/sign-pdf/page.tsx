"use client";

import { useState, useCallback, useRef } from "react";
import { useDropzone } from "react-dropzone";
import { PDFDocument } from "pdf-lib";
import * as pdfjsLib from "pdfjs-dist";
import {
  Upload, Download, Loader2, CheckCircle2, PenLine, Type, Image as ImageIcon,
  Trash2, ChevronLeft, ChevronRight, Eraser, RotateCw, X,
} from "lucide-react";
import { useUsage } from "../components/UsageProvider";

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

type PageData = { index: number; width: number; height: number; preview: string };

type PlacedSignature = {
  id: string;
  pageIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  imageData: string;
};

const SIG_W = 400;
const SIG_H = 150;
const HANDLE = 10;

export default function SignPDF() {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PageData[]>([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [placed, setPlaced] = useState<PlacedSignature[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Signature creation state
  const [sigTab, setSigTab] = useState<"draw" | "type" | "upload">("draw");
  const [signatureImage, setSignatureImage] = useState<string | null>(null);
  const [sigDims, setSigDims] = useState({ w: SIG_W, h: SIG_H });
  const [penColor, setPenColor] = useState("#000000");
  const [penSize, setPenSize] = useState(3);
  const [typedName, setTypedName] = useState("");

  // Drawing interaction
  const [isDrawing, setIsDrawing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [resizeStart, setResizeStart] = useState({ x: 0, y: 0, w: 0, h: 0, ox: 0, oy: 0 });
  const [rotateStart, setRotateStart] = useState(0);

  const [isProcessing, setIsProcessing] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const { enforce, consume } = useUsage();

  const sigCanvasRef = useRef<HTMLCanvasElement>(null);
  const pageContainerRef = useRef<HTMLDivElement>(null);
  const uploadRef = useRef<HTMLInputElement>(null);

  // ---------- Load PDF pages ----------
  const loadAllPages = async (pdfFile: File) => {
    const arrayBuffer = await pdfFile.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const out: PageData[] = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 1.0 });
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d")!;
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvas, canvasContext: ctx, viewport }).promise;
      out.push({ index: i - 1, width: viewport.width, height: viewport.height, preview: canvas.toDataURL("image/png") });
    }
    setPages(out);
  };

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
      setDownloadUrl(null);
      setPlaced([]);
      setSelectedId(null);
      setCurrentPage(0);
      try { await loadAllPages(acceptedFiles[0]); } catch (e) { console.error(e); }
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { "application/pdf": [".pdf"] }, maxFiles: 1,
  });

  // ---------- Signature canvas drawing ----------
  const sigCoords = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = sigCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
    return { x: (clientX - rect.left) * (canvas.width / rect.width), y: (clientY - rect.top) * (canvas.height / rect.height) };
  };

  const startDraw = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    const ctx = sigCanvasRef.current!.getContext("2d")!;
    const p = sigCoords(e);
    setIsDrawing(true);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  };
  const moveDraw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    e.preventDefault();
    const ctx = sigCanvasRef.current!.getContext("2d")!;
    const p = sigCoords(e);
    ctx.strokeStyle = penColor;
    ctx.lineWidth = penSize;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };
  const endDraw = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    // capture
    const data = sigCanvasRef.current!.toDataURL("image/png");
    setSignatureImage(data);
    setSigDims({ w: SIG_W, h: SIG_H });
  };

  const clearSignature = () => {
    const canvas = sigCanvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setSignatureImage(null);
  };

  const makeTypedSignature = () => {
    if (!typedName.trim()) return;
    const canvas = sigCanvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = penColor;
    ctx.font = `64px "Brush Script MT", "Segoe Script", "Lucida Handwriting", cursive`;
    ctx.textBaseline = "middle";
    ctx.fillText(typedName, 20, canvas.height / 2);
    const data = canvas.toDataURL("image/png");
    setSignatureImage(data);
    setSigDims({ w: SIG_W, h: SIG_H });
  };

  const handleUploadSig = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const data = ev.target?.result as string;
      const img = new Image();
      img.onload = () => { setSignatureImage(data); setSigDims({ w: img.width, h: img.height }); };
      img.src = data;
    };
    reader.readAsDataURL(f);
    e.target.value = "";
  };

  // ---------- Page interaction (stamp + move/resize/rotate) ----------
  const pageCoords = (e: React.MouseEvent) => {
    const rect = pageContainerRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const hitTest = (x: number, y: number, s: PlacedSignature): string | null => {
    const cx = s.x + s.width / 2, cy = s.y + s.height / 2;
    const dx = x - cx, dy = y - cy;
    const cos = Math.cos(-s.rotation), sin = Math.sin(-s.rotation);
    const lx = dx * cos - dy * sin + cx, ly = dx * sin + dy * cos + cy;
    // rotate handle
    if (Math.hypot(lx - cx, ly - (s.y - 28)) < 12) return "rotate";
    // resize (bottom-right)
    if (Math.abs(lx - (s.x + s.width)) < HANDLE && Math.abs(ly - (s.y + s.height)) < HANDLE) return "resize";
    // body
    if (lx >= s.x && lx <= s.x + s.width && ly >= s.y && ly <= s.y + s.height) return "body";
    return null;
  };

  const handlePageMouseDown = (e: React.MouseEvent) => {
    const c = pageCoords(e);
    if (selectedId) {
      const sel = placed.find((p) => p.id === selectedId);
      if (sel) {
        const hit = hitTest(c.x, c.y, sel);
        if (hit === "rotate") { setIsRotating(true); setRotateStart(Math.atan2(c.y - (sel.y + sel.height / 2), c.x - (sel.x + sel.width / 2))); return; }
        if (hit === "resize") { setIsResizing(true); setResizeStart({ x: c.x, y: c.y, w: sel.width, h: sel.height, ox: sel.x, oy: sel.y }); return; }
        if (hit === "body") { setIsDragging(true); setDragStart({ x: c.x - sel.x, y: c.y - sel.y }); return; }
      }
    }
    // find top-most placed
    for (let i = placed.length - 1; i >= 0; i--) {
      if (placed[i].pageIndex === currentPage && hitTest(c.x, c.y, placed[i])) {
        setSelectedId(placed[i].id); setIsDragging(true); setDragStart({ x: c.x - placed[i].x, y: c.y - placed[i].y }); return;
      }
    }
    // stamp new signature if one exists
    if (signatureImage) {
      const ratio = sigDims.h / sigDims.w;
      const w = 180, h = 180 * ratio;
      const newSig: PlacedSignature = {
        id: Date.now().toString(), pageIndex: currentPage,
        x: c.x - w / 2, y: c.y - h / 2, width: w, height: h, rotation: 0, imageData: signatureImage,
      };
      setPlaced((prev) => [...prev, newSig]);
      setSelectedId(newSig.id);
    } else {
      setSelectedId(null);
    }
  };

  const handlePageMouseMove = (e: React.MouseEvent) => {
    const c = pageCoords(e);
    if (isDragging && selectedId) {
      setPlaced((prev) => prev.map((p) => (p.id === selectedId ? { ...p, x: c.x - dragStart.x, y: c.y - dragStart.y } : p)));
    } else if (isResizing && selectedId) {
      const dx = c.x - resizeStart.x;
      setPlaced((prev) => prev.map((p) => {
        if (p.id !== selectedId) return p;
        const ratio = p.height / p.width;
        const nw = Math.max(40, resizeStart.w + dx);
        return { ...p, width: nw, height: nw * ratio };
      }));
    } else if (isRotating && selectedId) {
      const sel = placed.find((p) => p.id === selectedId)!;
      const cx = sel.x + sel.width / 2, cy = sel.y + sel.height / 2;
      const a = Math.atan2(c.y - cy, c.x - cx);
      setPlaced((prev) => prev.map((p) => (p.id === selectedId ? { ...p, rotation: p.rotation + (a - rotateStart) } : p)));
      setRotateStart(a);
    }
  };

  const handlePageMouseUp = () => { setIsDragging(false); setIsResizing(false); setIsRotating(false); };

  const deleteSelected = () => { if (selectedId) { setPlaced((prev) => prev.filter((p) => p.id !== selectedId)); setSelectedId(null); } };

  const selectedSig = placed.find((p) => p.id === selectedId && p.pageIndex === currentPage);

  // ---------- Save (flatten signatures onto original pages) ----------
  const handleSign = async () => {
    if (!file || placed.length === 0) return;
    if (!enforce(1)) return;
    setIsProcessing(true); setDownloadUrl(null);
    try {
      const fileBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(fileBuffer);

      // cache embedded images by dataURL
      const cache: Record<string, any> = {};
      for (const s of placed) {
        if (!cache[s.imageData]) {
          const bytes = Uint8Array.from(atob(s.imageData.split(",")[1]), (c) => c.charCodeAt(0));
          cache[s.imageData] = await pdfDoc.embedPng(bytes);
        }
        const page = pdfDoc.getPage(s.pageIndex);
        const { height: pageH } = page.getSize();
        const img = cache[s.imageData];
        const drawH = s.height, drawW = s.width;
        if (s.rotation === 0) {
          page.drawImage(img, { x: s.x, y: pageH - (s.y + drawH), width: drawW, height: drawH });
        } else {
          const cx = s.x + drawW / 2, cy = pageH - (s.y + drawH / 2);
          page.drawImage(img, { x: cx, y: cy, width: drawW, height: drawH, rotate: { type: 'degrees', angle: s.rotation * (180 / Math.PI) } });
        }
      }

      const pdfBytes = await pdfDoc.save();
      setDownloadUrl(URL.createObjectURL(new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" })));
      consume(1);
    } catch (error) { console.error(error); alert("Failed to sign PDF."); }
    finally { setIsProcessing(false); }
  };

  const reset = () => { setFile(null); setDownloadUrl(null); setPlaced([]); setPages([]); setCurrentPage(0); setSignatureImage(null); };

  if (downloadUrl) {
    return (
      <div className="max-w-md mx-auto p-6 mt-10">
        <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm text-center space-y-4">
          <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center"><CheckCircle2 className="w-8 h-8 text-green-600" /></div>
          <h2 className="text-2xl font-bold text-gray-800">Document Signed!</h2>
          <p className="text-sm text-gray-500">Your signature has been permanently embedded into the PDF.</p>
          <div className="flex flex-col space-y-3 pt-2">
            <a href={downloadUrl} download={`signed-${file?.name || "document.pdf"}`} className="flex items-center justify-center space-x-2 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-lg"><Download className="w-5 h-5" /><span>Download Signed PDF</span></a>
            <button onClick={reset} className="flex items-center justify-center space-x-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 px-6 rounded-lg"><Upload className="w-5 h-5" /><span>Sign Another</span></button>
          </div>
        </div>
      </div>
    );
  }

  const currentPageData = pages[currentPage];
  const pagePlaced = placed.filter((p) => p.pageIndex === currentPage);

  return (
    <div className="w-full p-6 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-gray-800">Sign PDF</h1>
        <p className="text-gray-500 max-w-2xl mx-auto">Draw, type, or upload your signature, then click anywhere on the document to stamp it. Signatures are permanently embedded.</p>
      </div>

      {!file && (
        <div {...getRootProps()} className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors max-w-3xl mx-auto ${isDragActive ? "border-indigo-500 bg-indigo-50" : "border-gray-300 hover:border-indigo-400"}`}>
          <input {...getInputProps()} />
          <Upload className="w-10 h-10 mx-auto text-gray-400 mb-2" />
          <p className="text-base font-medium text-gray-700">{isDragActive ? "Drop PDF here..." : "Drag & drop a PDF here"}</p>
        </div>
      )}

      {file && (
        <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr_280px] gap-4 w-full">
          {/* LEFT: Create signature */}
          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-3 h-fit">
            <h3 className="text-sm font-bold text-gray-700">Create Signature</h3>
            <div className="grid grid-cols-3 gap-1 bg-gray-100 p-1 rounded-lg">
              {[{ id: "draw", icon: PenLine, label: "Draw" }, { id: "type", icon: Type, label: "Type" }, { id: "upload", icon: ImageIcon, label: "Upload" }].map((t) => (
                <button key={t.id} onClick={() => setSigTab(t.id as any)} className={`flex items-center justify-center space-x-1 py-2 rounded-md text-xs font-medium ${sigTab === t.id ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500"}`}>
                  <t.icon className="w-3 h-3" /><span>{t.label}</span>
                </button>
              ))}
            </div>

            {sigTab === "draw" && (
              <div className="space-y-2">
                <canvas ref={sigCanvasRef} width={SIG_W} height={SIG_H}
                  className="w-full h-32 border-2 border-dashed border-gray-300 rounded-lg bg-white touch-none cursor-crosshair"
                  onMouseDown={startDraw} onMouseMove={moveDraw} onMouseUp={endDraw} onMouseLeave={endDraw}
                  onTouchStart={startDraw} onTouchMove={moveDraw} onTouchEnd={endDraw} />
                <div className="flex items-center space-x-2">
                  <input type="color" value={penColor} onChange={(e) => setPenColor(e.target.value)} className="w-8 h-8 rounded border cursor-pointer" />
                  <input type="range" min="1" max="8" value={penSize} onChange={(e) => setPenSize(Number(e.target.value))} className="flex-1 accent-indigo-600" />
                  <button onClick={clearSignature} className="p-2 text-red-500 hover:bg-red-50 rounded"><Eraser className="w-4 h-4" /></button>
                </div>
              </div>
            )}

            {sigTab === "type" && (
              <div className="space-y-2">
                <input value={typedName} onChange={(e) => setTypedName(e.target.value)} placeholder="Type your name..." className="w-full p-2 border border-gray-300 rounded-lg text-sm" />
                <div className="flex items-center space-x-2">
                  <input type="color" value={penColor} onChange={(e) => setPenColor(e.target.value)} className="w-8 h-8 rounded border cursor-pointer" />
                  <button onClick={makeTypedSignature} className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium py-2 rounded-lg">Generate</button>
                </div>
              </div>
            )}

            {sigTab === "upload" && (
              <div className="space-y-2">
                <button onClick={() => uploadRef.current?.click()} className="w-full border-2 border-dashed border-gray-300 rounded-lg p-4 text-sm text-gray-500 hover:border-indigo-400">Click to upload image</button>
                <p className="text-[10px] text-gray-400">Tip: use a transparent PNG for best results.</p>
              </div>
            )}

            {signatureImage && (
              <div className="space-y-2 pt-2 border-t">
                <p className="text-xs font-medium text-gray-600">Preview:</p>
                <div className="border border-gray-200 rounded-lg p-2 bg-gray-50 flex justify-center">
                  <img src={signatureImage} alt="signature" className="max-h-20 object-contain" />
                </div>
                <p className="text-[11px] text-indigo-600 font-medium">✓ Now click on the document to stamp it.</p>
              </div>
            )}
          </div>

          {/* CENTER: Page */}
          <div className="bg-gray-100 p-4 rounded-xl border border-gray-200 flex flex-col items-center space-y-4 min-h-[600px]">
            <div className="flex items-center space-x-4">
              <button onClick={() => setCurrentPage(Math.max(0, currentPage - 1))} disabled={currentPage === 0} className="p-2 rounded-lg bg-white border border-gray-300 hover:bg-gray-50 disabled:opacity-30"><ChevronLeft className="w-5 h-5" /></button>
              <span className="text-sm font-bold text-gray-700">Page {currentPage + 1} of {pages.length}</span>
              <button onClick={() => setCurrentPage(Math.min(pages.length - 1, currentPage + 1))} disabled={currentPage === pages.length - 1} className="p-2 rounded-lg bg-white border border-gray-300 hover:bg-gray-50 disabled:opacity-30"><ChevronRight className="w-5 h-5" /></button>
            </div>

            {currentPageData && (
              <div ref={pageContainerRef} className="relative bg-white shadow-lg select-none"
                style={{ width: currentPageData.width, height: currentPageData.height, cursor: signatureImage ? "copy" : "default" }}
                onMouseDown={handlePageMouseDown} onMouseMove={handlePageMouseMove} onMouseUp={handlePageMouseUp} onMouseLeave={handlePageMouseUp}>
                <img src={currentPageData.preview} alt="page" className="absolute inset-0 w-full h-full pointer-events-none" draggable={false} />
                {pagePlaced.map((s) => (
                  <div key={s.id} className="absolute" style={{ left: s.x, top: s.y, width: s.width, height: s.height, transform: `rotate(${s.rotation}rad)`, transformOrigin: "center", cursor: "move" }}>
                    <img src={s.imageData} alt="sig" className="w-full h-full object-contain pointer-events-none" draggable={false} />
                    {selectedId === s.id && (
                      <>
                        <div className="absolute inset-0 border-2 border-indigo-500 rounded pointer-events-none" />
                        <button onMouseDown={(e) => e.stopPropagation()} onClick={deleteSelected} className="absolute -top-3 -right-3 bg-red-500 text-white rounded-full p-0.5"><X className="w-3 h-3" /></button>
                        <div className="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-white border-2 border-indigo-500 rounded-full cursor-se-resize" onMouseDown={(e) => { e.stopPropagation(); setIsResizing(true); setResizeStart({ x: pageCoords(e as any).x, y: pageCoords(e as any).y, w: s.width, h: s.height, ox: s.x, oy: s.y }); }} />
                        <div className="absolute -top-7 left-1/2 -translate-x-1/2 w-3 h-3 bg-indigo-500 rounded-full cursor-grab" onMouseDown={(e) => { e.stopPropagation(); setIsRotating(true); const c = pageCoords(e as any); setRotateStart(Math.atan2(c.y - (s.y + s.height / 2), c.x - (s.x + s.width / 2))); }} />
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT: Actions */}
          <div className="space-y-4">
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-gray-700">Actions</h3>
              <p className="text-xs text-gray-500">{placed.length} signature(s) placed</p>
              {selectedSig && (
                <div className="space-y-2 border-t pt-2">
                  <label className="text-xs font-medium text-gray-700 flex items-center space-x-1"><RotateCw className="w-3 h-3" /><span>Rotation</span></label>
                  <input type="range" min="-180" max="180" value={Math.round((selectedSig.rotation * 180) / Math.PI)} onChange={(e) => setPlaced((prev) => prev.map((p) => p.id === selectedId ? { ...p, rotation: (Number(e.target.value) * Math.PI) / 180 } : p))} className="w-full accent-indigo-600" />
                  <button onClick={deleteSelected} className="w-full flex items-center justify-center space-x-2 bg-red-50 text-red-700 py-2 rounded-lg text-sm font-medium hover:bg-red-100"><Trash2 className="w-4 h-4" /><span>Delete</span></button>
                </div>
              )}
              <button onClick={handleSign} disabled={isProcessing || placed.length === 0}
                className="w-full flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white font-semibold py-3 rounded-lg transition-all">
                {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : <PenLine className="w-5 h-5" />}
                <span>{isProcessing ? "Signing..." : "Sign & Download"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
      <input ref={uploadRef} type="file" accept="image/png,image/jpeg" className="hidden" onChange={handleUploadSig} />
    </div>
  );
}