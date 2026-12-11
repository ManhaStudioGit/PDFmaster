"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { PDFDocument, PageSizes } from "pdf-lib";
import JSZip from "jszip";
import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors, DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext, useSortable, horizontalListSortingStrategy, arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Upload, Download, Loader2, X, GripVertical, Image as ImageIcon,
  CheckCircle2, Layers, FileText,
} from "lucide-react";

type ImageItem = { id: string; file: File; preview: string };

function SortableImageCard({ item, onRemove }: { item: ImageItem; onRemove: (id: string) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 };
  return (
    <div ref={setNodeRef} style={style} className="relative flex flex-col items-center bg-white border border-gray-200 rounded-lg p-2 shadow-sm hover:shadow-md transition-shadow group">
      <div {...attributes} {...listeners} className="absolute top-1 left-1 cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-700 bg-white/80 rounded p-0.5 z-10">
        <GripVertical className="w-4 h-4" />
      </div>
      <button onClick={() => onRemove(item.id)} className="absolute top-1 right-1 bg-red-500 hover:bg-red-600 text-white rounded-full p-1 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
        <X className="w-3 h-3" />
      </button>
      <div className="w-24 h-24 bg-gray-100 rounded flex items-center justify-center overflow-hidden border mt-4">
        <img src={item.preview} alt={item.file.name} className="w-full h-full object-cover" />
      </div>
      <p className="text-xs text-gray-700 mt-2 text-center truncate w-full px-1" title={item.file.name}>{item.file.name}</p>
    </div>
  );
}

export default function ImagesToPDF() {
  const [images, setImages] = useState<ImageItem[]>([]);
  const [mode, setMode] = useState<"combined" | "separate">("combined");
  const [pageSize, setPageSize] = useState<"a4" | "letter" | "fit">("a4");
  const [orientation, setOrientation] = useState<"portrait" | "landscape">("portrait");
  const [margin, setMargin] = useState(36);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  
  // Simple state for success screen
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [isZip, setIsZip] = useState(false);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newImages = acceptedFiles.map((file) => ({
      id: `${file.name}-${Date.now()}-${Math.random()}`, file, preview: URL.createObjectURL(file),
    }));
    setImages((prev) => [...prev, ...newImages]);
    setDownloadUrl(null); // Hide success screen if new images added
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { "image/png": [".png"], "image/jpeg": [".jpg", ".jpeg"] },
  });

  const removeImage = (id: string) => { 
    setImages((p) => p.filter((i) => i.id !== id)); 
    setDownloadUrl(null); 
  };
  
  const handleDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (over && active.id !== over.id) setImages((p) => {
      const o = p.findIndex((i) => i.id === active.id), n = p.findIndex((i) => i.id === over.id);
      return arrayMove(p, o, n);
    });
  };

  const buildPage = async (doc: PDFDocument, img: ImageItem) => {
    const bytes = await img.file.arrayBuffer();
    const image = img.file.type === "image/png" ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
    const w = image.width, h = image.height;
    let pw, ph;
    if (pageSize === "fit") { pw = w; ph = h; }
    else {
      const base = pageSize === "a4" ? PageSizes.A4 : PageSizes.Letter;
      [pw, ph] = orientation === "portrait" ? base : [base[1], base[0]];
    }
    const page = doc.addPage([pw, ph]);
    const aw = pw - margin * 2, ah = ph - margin * 2;
    const s = Math.min(aw / w, ah / h);
    const sw = w * s, sh = h * s;
    page.drawImage(image, { x: (pw - sw) / 2, y: (ph - sh) / 2, width: sw, height: sh });
  };

  const handleConvert = async () => {
    if (images.length === 0) return;
    setIsProcessing(true); setProgress(0); setDownloadUrl(null);
    
    try {
      if (mode === "combined") {
        const doc = await PDFDocument.create();
        for (let i = 0; i < images.length; i++) { 
          await buildPage(doc, images[i]); 
          setProgress(Math.round(((i + 1) / images.length) * 100)); 
        }
        const out = await doc.save();
        setDownloadUrl(URL.createObjectURL(new Blob([out], { type: "application/pdf" })));
        setIsZip(false);
      } else {
        const zip = new JSZip();
        for (let i = 0; i < images.length; i++) {
          const doc = await PDFDocument.create();
          await buildPage(doc, images[i]);
          const out = await doc.save();
          zip.file(`image-${i + 1}.pdf`, out);
          setProgress(Math.round(((i + 1) / images.length) * 100));
        }
        const blob = await zip.generateAsync({ type: "blob" });
        setDownloadUrl(URL.createObjectURL(blob));
        setIsZip(true);
      }
    } catch (err) {
      console.error("Conversion Error:", err); 
      alert("Conversion failed. Check console for details."); 
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => { setImages([]); setDownloadUrl(null); setIsZip(false); setProgress(0); };

  // ---------- SUCCESS SCREEN ----------
  if (downloadUrl) {
    return (
      <div className="max-w-md mx-auto p-6 mt-10">
        <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm text-center space-y-4">
          <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800">{isZip ? "ZIP Ready!" : "PDF Ready!"}</h2>
          <p className="text-sm text-gray-500">
            {isZip ? `${images.length} separate PDFs packaged into one ZIP.` : `Your ${images.length}-page PDF is ready.`}
          </p>
          <div className="flex flex-col space-y-3 pt-2">
            <a href={downloadUrl} download={isZip ? "images-to-pdf.zip" : "images-converted.pdf"}
               className="flex items-center justify-center space-x-2 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-lg transition-all shadow-md">
              <Download className="w-5 h-5" /><span>Download {isZip ? "ZIP" : "PDF"}</span>
            </a>
            <button onClick={reset} className="flex items-center justify-center space-x-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 px-6 rounded-lg transition-all">
              <Upload className="w-5 h-5" /><span>Convert Another</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------- MAIN UI ----------
  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold text-center text-gray-800">Images to PDF</h1>
      <p className="text-center text-gray-500">Convert JPG and PNG images into PDF documents.</p>

      <div {...getRootProps()} className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${isDragActive ? "border-indigo-500 bg-indigo-50" : "border-gray-300 hover:border-indigo-400"}`}>
        <input {...getInputProps()} />
        <ImageIcon className="w-10 h-10 mx-auto text-gray-400 mb-2" />
        <p className="text-base font-medium text-gray-700">{isDragActive ? "Drop images here..." : "Drag & drop images here, or click to select"}</p>
      </div>

      {images.length > 0 && (
        <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={images.map((i) => i.id)} strategy={horizontalListSortingStrategy}>
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
                {images.map((img) => <SortableImageCard key={img.id} item={img} onRemove={removeImage} />)}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      )}

      {images.length > 0 && (
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-6">
          <div className="grid grid-cols-2 gap-2 bg-gray-100 p-1 rounded-lg">
            <button onClick={() => setMode("combined")} className={`flex items-center justify-center space-x-2 py-2 px-3 rounded-md text-sm font-medium transition-all ${mode === "combined" ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500"}`}>
              <Layers className="w-4 h-4" /><span>One Combined PDF</span>
            </button>
            <button onClick={() => setMode("separate")} className={`flex items-center justify-center space-x-2 py-2 px-3 rounded-md text-sm font-medium transition-all ${mode === "separate" ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500"}`}>
              <FileText className="w-4 h-4" /><span>Separate PDFs (ZIP)</span>
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <select value={pageSize} onChange={(e) => setPageSize(e.target.value as any)} className="w-full p-2 border border-gray-300 rounded-lg text-sm">
              <option value="a4">A4</option><option value="letter">US Letter</option><option value="fit">Fit to Image</option>
            </select>
            {pageSize !== "fit" && (
              <select value={orientation} onChange={(e) => setOrientation(e.target.value as any)} className="w-full p-2 border border-gray-300 rounded-lg text-sm">
                <option value="portrait">Portrait</option><option value="landscape">Landscape</option>
              </select>
            )}
          </div>
        </div>
      )}

      {isProcessing && (
        <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden"><div className="bg-indigo-600 h-3 rounded-full transition-all duration-300" style={{ width: `${progress}%` }} /></div>
      )}

      <div className="flex justify-center pt-4">
        <button onClick={handleConvert} disabled={images.length === 0 || isProcessing}
          className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white font-semibold py-3 px-8 rounded-lg transition-all shadow-md">
          {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : <ImageIcon className="w-5 h-5" />}
          <span>{isProcessing ? "Converting..." : "Convert to PDF"}</span>
        </button>
      </div>
    </div>
  );
}