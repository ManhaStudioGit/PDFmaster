"use client";

import { useState, useCallback, useRef, type PointerEvent } from "react";
import { useDropzone } from "react-dropzone";
import {
  Upload, Download, Loader2, CheckCircle2, PenLine, Type, Image as ImageIcon,
  Trash2, ChevronLeft, ChevronRight, Eraser, RotateCw, X,
} from "lucide-react";
import { useUsage } from "../components/UsageProvider";
import ErrorNotice from "../components/ErrorNotice";
import LoadingPages from "../components/LoadingPages";
import PageStage, { pagePoint } from "../components/PageStage";
import { PICTURE_FAILED, loadForSaving, pdfBlob, readPicture } from "../lib/browser";
import { NOT_A_PDF, SAVE_FAILED, describeError } from "../lib/pdfErrors";
import { renderPreviews, type PagePreview, type Progress } from "../lib/pdfjs";
import { dataUrlToBytes } from "../lib/pdf/edit.ts";
import { rotateAround, centerOf, type Box, type Point } from "../lib/pdf/geometry.ts";
import { addSignatures } from "../lib/pdf/stamps.ts";
import { useDownload } from "../lib/useDownload";
import { useHandedFiles } from "../lib/handedFiles";


type PlacedSignature = Box & {
  id: string;
  pageIndex: number;
  rotation: number;
  imageData: string;
};

type SignatureTab = "draw" | "type" | "upload";
type Drag =
  | { kind: "move"; offset: Point }
  | { kind: "resize"; startX: number; width: number }
  | { kind: "rotate"; angle: number };

const SIG_W = 400;
const SIG_H = 150;
const HANDLE = 16;
const SIGNATURE_FONT = `"Brush Script MT", "Segoe Script", "Lucida Handwriting", cursive`;

export default function SignPDF() {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PagePreview[]>([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [placed, setPlaced] = useState<PlacedSignature[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Signature creation state
  const [sigTab, setSigTab] = useState<SignatureTab>("draw");
  const [signatureImage, setSignatureImage] = useState<string | null>(null);
  const [sigDims, setSigDims] = useState({ w: SIG_W, h: SIG_H });
  const [penColor, setPenColor] = useState("#000000");
  const [penSize, setPenSize] = useState(3);
  const [typedName, setTypedName] = useState("");

  // Drawing interaction
  const [isDrawing, setIsDrawing] = useState(false);
  const drag = useRef<Drag | null>(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [loading, setLoading] = useState<Progress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloadUrl, setDownload] = useDownload();
  const { enforce, consume } = useUsage();

  const sigCanvasRef = useRef<HTMLCanvasElement>(null);
  const uploadRef = useRef<HTMLInputElement>(null);

  const reset = useCallback(() => {
    setFile(null);
    setDownload(null);
    setPlaced([]);
    setSelectedId(null);
    setPages([]);
    setCurrentPage(0);
    setSignatureImage(null);
  }, [setDownload]);

  // ---------- Load PDF pages ----------
  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;
    reset();
    setError(null);
    setFile(acceptedFiles[0]);
    setLoading({ current: 0, total: 0 });
    try {
      setPages(await renderPreviews(acceptedFiles[0], { forEditing: true, onProgress: setLoading }));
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

  // ---------- Signature canvas drawing ----------
  const sigCoords = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget;
    const rect = canvas.getBoundingClientRect();
    return { x: (e.clientX - rect.left) * (canvas.width / rect.width), y: (e.clientY - rect.top) * (canvas.height / rect.height) };
  };

  const startDraw = (e: PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const ctx = e.currentTarget.getContext("2d")!;
    const p = sigCoords(e);
    setIsDrawing(true);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  };
  const moveDraw = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const ctx = e.currentTarget.getContext("2d")!;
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
    // The drawing area is not on screen in this tab, so the name gets its own canvas
    const canvas = document.createElement("canvas");
    canvas.width = SIG_W;
    canvas.height = SIG_H;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = penColor;
    // Shrink long names to fit
    const available = SIG_W - 40;
    ctx.font = `64px ${SIGNATURE_FONT}`;
    const size = Math.min(64, (64 * available) / ctx.measureText(typedName).width);
    ctx.font = `${size}px ${SIGNATURE_FONT}`;
    ctx.textBaseline = "middle";
    ctx.fillText(typedName, 20, canvas.height / 2);
    const data = canvas.toDataURL("image/png");
    setSignatureImage(data);
    setSigDims({ w: SIG_W, h: SIG_H });
  };

  const handleUploadSig = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setError(null);
    try {
      const { imageData, width, height } = await readPicture(f);
      setSignatureImage(imageData);
      setSigDims({ w: width, h: height });
    } catch (err) {
      setError(describeError(err, PICTURE_FAILED));
    }
  };

  // ---------- Page interaction (stamp + move/resize/rotate) ----------
  const hitTest = (point: Point, s: PlacedSignature): Drag["kind"] | null => {
    const { x, y } = rotateAround(point, centerOf(s), -s.rotation);
    if (Math.hypot(x - (s.x + s.width / 2), y - (s.y - 28)) < HANDLE) return "rotate";
    if (Math.abs(x - (s.x + s.width)) < HANDLE && Math.abs(y - (s.y + s.height)) < HANDLE) return "resize";
    if (x >= s.x && x <= s.x + s.width && y >= s.y && y <= s.y + s.height) return "move";
    return null;
  };

  const angleTo = (point: Point, s: PlacedSignature) => {
    const center = centerOf(s);
    return Math.atan2(point.y - center.y, point.x - center.x);
  };

  const pointOnPage = (e: PointerEvent<HTMLDivElement>) =>
    pagePoint(e, e.currentTarget, pages[currentPage].width);

  const handlePagePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const point = pointOnPage(e);
    e.currentTarget.setPointerCapture(e.pointerId);

    const onPage = placed.filter((p) => p.pageIndex === currentPage).reverse();
    const selected = onPage.find((p) => p.id === selectedId);
    const handle = selected && hitTest(point, selected);
    if (selected && handle === "rotate") {
      drag.current = { kind: "rotate", angle: angleTo(point, selected) };
      return;
    }
    if (selected && handle === "resize") {
      drag.current = { kind: "resize", startX: point.x, width: selected.width };
      return;
    }
    const target = handle ? selected : onPage.find((p) => hitTest(point, p) === "move");
    if (target) {
      setSelectedId(target.id);
      drag.current = { kind: "move", offset: { x: point.x - target.x, y: point.y - target.y } };
      return;
    }
    if (!signatureImage) {
      setSelectedId(null);
      return;
    }
    // stamp a new signature
    const width = 180, height = (width * sigDims.h) / sigDims.w;
    const added: PlacedSignature = {
      id: crypto.randomUUID(), pageIndex: currentPage, imageData: signatureImage, rotation: 0,
      x: point.x - width / 2, y: point.y - height / 2, width, height,
    };
    setPlaced((prev) => [...prev, added]);
    setSelectedId(added.id);
  };

  const handlePagePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const action = drag.current;
    if (!action) return;
    const point = pointOnPage(e);
    const selected = placed.find((p) => p.id === selectedId);
    if (!selected) return;

    let changes: Partial<PlacedSignature>;
    if (action.kind === "move") {
      changes = { x: point.x - action.offset.x, y: point.y - action.offset.y };
    } else if (action.kind === "resize") {
      const width = Math.max(40, action.width + point.x - action.startX);
      changes = { width, height: (width * selected.height) / selected.width };
    } else {
      const angle = angleTo(point, selected);
      changes = { rotation: selected.rotation + angle - action.angle };
      action.angle = angle;
    }
    setPlaced((prev) => prev.map((p) => (p.id === selectedId ? { ...p, ...changes } : p)));
  };

  const endPageDrag = () => { drag.current = null; };

  const deleteSelected = () => { if (selectedId) { setPlaced((prev) => prev.filter((p) => p.id !== selectedId)); setSelectedId(null); } };

  const selectedSig = placed.find((p) => p.id === selectedId && p.pageIndex === currentPage);

  // ---------- Save (flatten signatures onto original pages) ----------
  const handleSign = async () => {
    if (!file || placed.length === 0) return;
    if (!enforce(1)) return;
    setIsProcessing(true); setError(null); setDownload(null);
    try {
      const source = await loadForSaving(file);
      // The same signature is stored once, however often it is used
      const images = new Map(placed.map((s) => [s.imageData, dataUrlToBytes(s.imageData)]));
      const signed = await addSignatures(source, placed.map((s) => ({ ...s, image: images.get(s.imageData)! })));
      setDownload(pdfBlob(signed));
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
          <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center"><CheckCircle2 className="w-8 h-8 text-green-600" /></div>
          <h2 className="text-2xl font-bold text-gray-800">Document Signed!</h2>
          <p className="text-sm text-gray-500">Your signature was added to the page as a picture. It is not a certificate-based digital signature.</p>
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
        <p className="text-gray-500 max-w-2xl mx-auto">Draw, type, or upload your signature, then click or tap the page to place it. The signature is added as a picture.</p>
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
        <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr_280px] gap-4 w-full">
          {/* LEFT: Create signature */}
          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-3 h-fit">
            <h3 className="text-sm font-bold text-gray-700">Create Signature</h3>
            <div className="grid grid-cols-3 gap-1 bg-gray-100 p-1 rounded-lg">
              {([{ id: "draw", icon: PenLine, label: "Draw" }, { id: "type", icon: Type, label: "Type" }, { id: "upload", icon: ImageIcon, label: "Upload" }] as const).map((t) => (
                <button key={t.id} onClick={() => setSigTab(t.id)} className={`flex items-center justify-center space-x-1 py-2 rounded-md text-xs font-medium ${sigTab === t.id ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500"}`}>
                  <t.icon className="w-3 h-3" /><span>{t.label}</span>
                </button>
              ))}
            </div>

            {sigTab === "draw" && (
              <div className="space-y-2">
                <canvas ref={sigCanvasRef} width={SIG_W} height={SIG_H}
                  className="w-full h-32 border-2 border-dashed border-gray-300 rounded-lg bg-white touch-none cursor-crosshair"
                  onPointerDown={startDraw} onPointerMove={moveDraw} onPointerUp={endDraw} onPointerCancel={endDraw} />
                <div className="flex items-center space-x-2">
                  <input type="color" value={penColor} onChange={(e) => setPenColor(e.target.value)} className="w-8 h-8 rounded border cursor-pointer" />
                  <input type="range" min="1" max="8" value={penSize} onChange={(e) => setPenSize(Number(e.target.value))} className="flex-1 accent-indigo-600" />
                  <button onClick={clearSignature} aria-label="Clear signature" className="p-2 text-red-500 hover:bg-red-50 rounded"><Eraser className="w-4 h-4" /></button>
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
                <p className="text-[11px] text-indigo-600 font-medium">✓ Now click or tap the page to place it.</p>
              </div>
            )}
          </div>

          {/* CENTER: Page */}
          <div className="min-w-0 bg-gray-100 p-4 rounded-xl border border-gray-200 flex flex-col items-center space-y-4 min-h-[600px]">
            <div className="flex items-center space-x-4">
              <button onClick={() => setCurrentPage(Math.max(0, currentPage - 1))} disabled={currentPage === 0} aria-label="Previous page" className="p-2 rounded-lg bg-white border border-gray-300 hover:bg-gray-50 disabled:opacity-30"><ChevronLeft className="w-5 h-5" /></button>
              <span className="text-sm font-bold text-gray-700">Page {currentPage + 1} of {pages.length}</span>
              <button onClick={() => setCurrentPage(Math.min(pages.length - 1, currentPage + 1))} disabled={currentPage === pages.length - 1} aria-label="Next page" className="p-2 rounded-lg bg-white border border-gray-300 hover:bg-gray-50 disabled:opacity-30"><ChevronRight className="w-5 h-5" /></button>
            </div>

            {currentPageData && (
              <PageStage
                width={currentPageData.width}
                height={currentPageData.height}
                src={currentPageData.url}
                label={`Page ${currentPage + 1}`}
                style={{ cursor: signatureImage ? "copy" : "default", touchAction: "none" }}
                onPointerDown={handlePagePointerDown}
                onPointerMove={handlePagePointerMove}
                onPointerUp={endPageDrag}
                onPointerCancel={endPageDrag}
              >
                {pagePlaced.map((s) => (
                  <div key={s.id} className="absolute" style={{ left: s.x, top: s.y, width: s.width, height: s.height, transform: `rotate(${s.rotation}rad)`, transformOrigin: "center", cursor: "move" }}>
                    <img src={s.imageData} alt="sig" className="w-full h-full pointer-events-none" draggable={false} />
                    {selectedId === s.id && (
                      <>
                        <div className="absolute inset-0 border-2 border-indigo-500 rounded pointer-events-none" />
                        <button aria-label="Delete signature" onPointerDown={(e) => e.stopPropagation()} onClick={deleteSelected} className="absolute -top-3 -right-3 bg-red-500 text-white rounded-full p-0.5"><X className="w-3 h-3" /></button>
                        <div className="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-white border-2 border-indigo-500 rounded-full cursor-se-resize" />
                        <div className="absolute -top-[34px] left-1/2 -translate-x-1/2 w-3 h-3 bg-indigo-500 rounded-full cursor-grab" />
                      </>
                    )}
                  </div>
                ))}
              </PageStage>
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
              <button onClick={reset} className="w-full text-sm text-indigo-600 hover:underline">Choose another file</button>
            </div>
          </div>
        </div>
      )}
      <input ref={uploadRef} type="file" accept="image/png,image/jpeg" className="hidden" onChange={handleUploadSig} />
    </div>
  );
}
