"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { useDropzone } from "react-dropzone";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import * as pdfjsLib from "pdfjs-dist";
import {
  Upload, Download, Loader2, CheckCircle2, Type, Image as ImageIcon,
  Square, Circle, Pencil, MousePointer, Trash2, Undo2, Redo2, Eraser,
  RotateCw, Palette, Plus, FileText,
} from "lucide-react";
import { useUsage } from "../components/UsageProvider";

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

type Tool = "select" | "text" | "image" | "rectangle" | "circle" | "draw" | "whiteout";

type Annotation = {
  id: string;
  type: Tool;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  text?: string;
  fontSize: number;
  color: string;
  fillColor: string;
  strokeWidth: number;
  points?: { x: number; y: number }[];
  imageData?: string;
};

type PageData = {
  id: string;
  width: number;
  height: number;
  originalImage: string;
  annotations: Annotation[];
  sourceType?: "image" | "pdf";
  imageData?: string;
};

const HANDLE_SIZE = 10;
const ROTATE_HANDLE_DIST = 30;
const HIT_TOLERANCE = 18; // much more forgiving hit zone for drawings

// Compute a proper bounding box for a freehand path
function computeBBox(points: { x: number; y: number }[]) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

// Point-to-line-segment distance (used for freehand hit testing)
function pointToSegmentDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.sqrt((px - x1) ** 2 + (py - y1) ** 2);
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  return Math.sqrt((px - projX) ** 2 + (py - projY) ** 2);
}

export default function EditPDF() {
  const [file, setFile] = useState<File | null>(null);
  const [tool, setTool] = useState<Tool>("select");
  const [pages, setPages] = useState<PageData[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedPageId, setSelectedPageId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [history, setHistory] = useState<PageData[][]>([]);
  const [redoStack, setRedoStack] = useState<PageData[][]>([]);
  const { enforce, consume } = useUsage();

  const [drawColor, setDrawColor] = useState("#000000");
  const [textColor, setTextColor] = useState("#000000");
  const [fontSize, setFontSize] = useState(16);
  const [strokeWidth, setStrokeWidth] = useState(3);

  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [resizeHandle, setResizeHandle] = useState("");
  const [resizeStart, setResizeStart] = useState({ x: 0, y: 0, w: 0, h: 0, ox: 0, oy: 0 });
  const [rotateStart, setRotateStart] = useState(0);
  const [currentPath, setCurrentPath] = useState<{ x: number; y: number }[]>([]);
  const [shapeStart, setShapeStart] = useState<{ x: number; y: number } | null>(null);
  const [tempShape, setTempShape] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [textInput, setTextInput] = useState<{ pageId: string; x: number; y: number; value: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);

  const loadPdfPages = async (pdfFile: File): Promise<PageData[]> => {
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
        id: `page-${Date.now()}-${i}`,
        width: viewport.width,
        height: viewport.height,
        originalImage: canvas.toDataURL("image/png"),
        annotations: [],
      });
    }
    return newPages;
  };

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      const pdfFile = acceptedFiles[0];
      setFile(pdfFile);
      setDownloadUrl(null);
      setSelectedId(null);
      setSelectedPageId(null);
      setHistory([]);
      setRedoStack([]);
      setTextInput(null);
      try {
        const loadedPages = await loadPdfPages(pdfFile);
        setPages(loadedPages);
        if (loadedPages.length > 0) setSelectedPageId(loadedPages[0].id);
      } catch (e) { console.error(e); }
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { "application/pdf": [".pdf"] }, maxFiles: 1,
  });

  const pushHistory = useCallback((newPages: PageData[]) => {
    setHistory((h) => [...h.slice(-30), pages]);
    setRedoStack([]);
    setPages(newPages);
  }, [pages]);

  const updatePage = (pageId: string, updater: (p: PageData) => PageData) => {
    setPages((prev) => prev.map((p) => (p.id === pageId ? updater(p) : p)));
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setRedoStack((r) => [...r, pages]);
    setHistory((h) => h.slice(0, -1));
    setPages(prev);
    setSelectedId(null);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setHistory((h) => [...h, pages]);
    setRedoStack((r) => r.slice(0, -1));
    setPages(next);
    setSelectedId(null);
  };

  // ---------- Drawing ----------
  const drawAnnotation = (ctx: CanvasRenderingContext2D, ann: Annotation) => {
    ctx.save();
    const cx = ann.x + ann.width / 2;
    const cy = ann.y + ann.height / 2;
    ctx.translate(cx, cy);
    ctx.rotate(ann.rotation);
    ctx.translate(-cx, -cy);

    if (ann.type === "text" && ann.text) {
      ctx.font = `${ann.fontSize}px Helvetica, Arial, sans-serif`;
      ctx.fillStyle = ann.color;
      ctx.textBaseline = "top";
      ctx.fillText(ann.text, ann.x, ann.y);
      const metrics = ctx.measureText(ann.text);
      ann.width = Math.max(ann.width, metrics.width);
      ann.height = Math.max(ann.height, ann.fontSize * 1.2);
    } else if (ann.type === "rectangle" || ann.type === "whiteout") {
      ctx.fillStyle = ann.fillColor;
      ctx.fillRect(ann.x, ann.y, ann.width, ann.height);
      if (ann.strokeWidth > 0) {
        ctx.strokeStyle = ann.color;
        ctx.lineWidth = ann.strokeWidth;
        ctx.strokeRect(ann.x, ann.y, ann.width, ann.height);
      }
    } else if (ann.type === "circle") {
      ctx.fillStyle = ann.fillColor;
      ctx.beginPath();
      ctx.ellipse(cx, cy, ann.width / 2, ann.height / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      if (ann.strokeWidth > 0) {
        ctx.strokeStyle = ann.color;
        ctx.lineWidth = ann.strokeWidth;
        ctx.stroke();
      }
    } else if (ann.type === "draw" && ann.points && ann.points.length > 0) {
      ctx.strokeStyle = ann.color;
      ctx.lineWidth = ann.strokeWidth;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(ann.points[0].x, ann.points[0].y);
      for (let i = 1; i < ann.points.length; i++) ctx.lineTo(ann.points[i].x, ann.points[i].y);
      ctx.stroke();
    } else if (ann.type === "image" && ann.imageData) {
      const img = new Image();
      img.src = ann.imageData;
      if (img.complete) ctx.drawImage(img, ann.x, ann.y, ann.width, ann.height);
    }
    ctx.restore();
  };

  const drawSelectionUI = (ctx: CanvasRenderingContext2D, ann: Annotation) => {
    ctx.save();
    const cx = ann.x + ann.width / 2;
    const cy = ann.y + ann.height / 2;
    ctx.translate(cx, cy);
    ctx.rotate(ann.rotation);
    ctx.translate(-cx, -cy);

    ctx.strokeStyle = "#6366f1";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(ann.x, ann.y, ann.width, ann.height);
    ctx.setLineDash([]);

    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#6366f1";
    ctx.lineWidth = 1.5;
    const handles = [
      { x: ann.x, y: ann.y },
      { x: ann.x + ann.width / 2, y: ann.y },
      { x: ann.x + ann.width, y: ann.y },
      { x: ann.x + ann.width, y: ann.y + ann.height / 2 },
      { x: ann.x + ann.width, y: ann.y + ann.height },
      { x: ann.x + ann.width / 2, y: ann.y + ann.height },
      { x: ann.x, y: ann.y + ann.height },
      { x: ann.x, y: ann.y + ann.height / 2 },
    ];
    handles.forEach((h) => {
      ctx.fillRect(h.x - HANDLE_SIZE / 2, h.y - HANDLE_SIZE / 2, HANDLE_SIZE, HANDLE_SIZE);
      ctx.strokeRect(h.x - HANDLE_SIZE / 2, h.y - HANDLE_SIZE / 2, HANDLE_SIZE, HANDLE_SIZE);
    });

    ctx.beginPath();
    ctx.moveTo(cx, ann.y);
    ctx.lineTo(cx, ann.y - ROTATE_HANDLE_DIST);
    ctx.strokeStyle = "#6366f1";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, ann.y - ROTATE_HANDLE_DIST, 7, 0, Math.PI * 2);
    ctx.fillStyle = "#6366f1";
    ctx.fill();
    ctx.restore();
  };

  // ---------- Page Canvas Component ----------
  const PageCanvas = ({ page }: { page: PageData }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      if (!canvasRef.current) return;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d")!;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      page.annotations.forEach((ann) => drawAnnotation(ctx, ann));

      if (tempShape && selectedPageId === page.id && (tool === "rectangle" || tool === "circle" || tool === "whiteout")) {
        ctx.save();
        ctx.strokeStyle = "#6366f1";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        if (tool === "circle") {
          ctx.beginPath();
          ctx.ellipse(
            tempShape.x + tempShape.w / 2, tempShape.y + tempShape.h / 2,
            Math.abs(tempShape.w) / 2, Math.abs(tempShape.h) / 2, 0, 0, Math.PI * 2
          );
          ctx.stroke();
        } else {
          ctx.strokeRect(tempShape.x, tempShape.y, tempShape.w, tempShape.h);
        }
        ctx.restore();
      }

      if (currentPath.length > 1 && selectedPageId === page.id) {
        ctx.save();
        ctx.strokeStyle = drawColor;
        ctx.lineWidth = strokeWidth;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(currentPath[0].x, currentPath[0].y);
        for (let i = 1; i < currentPath.length; i++) ctx.lineTo(currentPath[i].x, currentPath[i].y);
        ctx.stroke();
        ctx.restore();
      }

      if (selectedId && selectedPageId === page.id) {
        const sel = page.annotations.find((a) => a.id === selectedId);
        if (sel) drawSelectionUI(ctx, sel);
      }
    }, [page.annotations, tempShape, currentPath, tool, selectedId, selectedPageId, drawColor, strokeWidth]);

    const getCoords = (e: React.MouseEvent) => {
      if (!containerRef.current) return { x: 0, y: 0 };
      const rect = containerRef.current.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    // Robust hit test — works for freehand drawings via line-segment distance
    const hitTest = (x: number, y: number, ann: Annotation): string | null => {
      const cx = ann.x + ann.width / 2;
      const cy = ann.y + ann.height / 2;
      const dx = x - cx;
      const dy = y - cy;
      const cos = Math.cos(-ann.rotation);
      const sin = Math.sin(-ann.rotation);
      const lx = dx * cos - dy * sin + cx;
      const ly = dx * sin + dy * cos + cy;

      // Rotate handle
      const rotHandleY = ann.y - ROTATE_HANDLE_DIST;
      if (Math.sqrt((lx - cx) ** 2 + (ly - rotHandleY) ** 2) < 12) return "rotate";

      // Resize handles
      const handles = [
        { name: "nw", x: ann.x, y: ann.y },
        { name: "n", x: ann.x + ann.width / 2, y: ann.y },
        { name: "ne", x: ann.x + ann.width, y: ann.y },
        { name: "e", x: ann.x + ann.width, y: ann.y + ann.height / 2 },
        { name: "se", x: ann.x + ann.width, y: ann.y + ann.height },
        { name: "s", x: ann.x + ann.width / 2, y: ann.y + ann.height },
        { name: "sw", x: ann.x, y: ann.y + ann.height },
        { name: "w", x: ann.x, y: ann.y + ann.height / 2 },
      ];
      for (const h of handles) {
        if (Math.abs(lx - h.x) < HANDLE_SIZE && Math.abs(ly - h.y) < HANDLE_SIZE) return `resize-${h.name}`;
      }

      // Freehand: check distance to each line segment
      if (ann.type === "draw" && ann.points && ann.points.length > 1) {
        const tolerance = HIT_TOLERANCE + (ann.strokeWidth || 2);
        for (let i = 0; i < ann.points.length - 1; i++) {
          const d = pointToSegmentDist(lx, ly, ann.points[i].x, ann.points[i].y, ann.points[i + 1].x, ann.points[i + 1].y);
          if (d < tolerance) return "body";
        }
        return null;
      }

      // Other shapes: bounding box
      if (lx >= ann.x && lx <= ann.x + ann.width && ly >= ann.y && ly <= ann.y + ann.height) return "body";
      return null;
    };

    const handleMouseDown = (e: React.MouseEvent) => {
      const coords = getCoords(e);
      setSelectedPageId(page.id);

      if (tool === "select") {
        if (selectedId && selectedPageId === page.id) {
          const sel = page.annotations.find((a) => a.id === selectedId);
          if (sel) {
            const hit = hitTest(coords.x, coords.y, sel);
            if (hit === "rotate") {
              setIsRotating(true);
              setRotateStart(Math.atan2(coords.y - (sel.y + sel.height / 2), coords.x - (sel.x + sel.width / 2)));
              return;
            }
            if (hit?.startsWith("resize-")) {
              setIsResizing(true);
              setResizeHandle(hit.replace("resize-", ""));
              setResizeStart({ x: coords.x, y: coords.y, w: sel.width, h: sel.height, ox: sel.x, oy: sel.y });
              return;
            }
            if (hit === "body") {
              setIsDragging(true);
              setDragStart({ x: coords.x - sel.x, y: coords.y - sel.y });
              return;
            }
          }
        }
        for (let i = page.annotations.length - 1; i >= 0; i--) {
          const hit = hitTest(coords.x, coords.y, page.annotations[i]);
          if (hit) {
            setSelectedId(page.annotations[i].id);
            setIsDragging(true);
            setDragStart({ x: coords.x - page.annotations[i].x, y: coords.y - page.annotations[i].y });
            return;
          }
        }
        setSelectedId(null);
      } else if (tool === "text") {
        setTextInput({ pageId: page.id, x: coords.x, y: coords.y, value: "" });
      } else if (tool === "image") {
        fileInputRef.current?.click();
      } else if (tool === "rectangle" || tool === "circle" || tool === "whiteout") {
        setIsDrawing(true);
        setShapeStart(coords);
      } else if (tool === "draw") {
        setIsDrawing(true);
        setCurrentPath([coords]);
      }
    };

    const handleMouseMove = (e: React.MouseEvent) => {
      const coords = getCoords(e);

      if (isDragging && selectedId && selectedPageId === page.id) {
        updatePage(page.id, (p) => ({
          ...p,
          annotations: p.annotations.map((a) =>
            a.id === selectedId ? { ...a, x: coords.x - dragStart.x, y: coords.y - dragStart.y } : a
          ),
        }));
      } else if (isResizing && selectedId && selectedPageId === page.id) {
        const dx = coords.x - resizeStart.x;
        const dy = coords.y - resizeStart.y;
        updatePage(page.id, (p) => ({
          ...p,
          annotations: p.annotations.map((a) => {
            if (a.id !== selectedId) return a;
            let { x, y, width, height } = a;
            const h = resizeHandle;
            if (h.includes("e")) width = Math.max(20, resizeStart.w + dx);
            if (h.includes("w")) { x = resizeStart.ox + dx; width = Math.max(20, resizeStart.w - dx); }
            if (h.includes("s")) height = Math.max(20, resizeStart.h + dy);
            if (h.includes("n")) { y = resizeStart.oy + dy; height = Math.max(20, resizeStart.h - dy); }
            return { ...a, x, y, width, height };
          }),
        }));
      } else if (isRotating && selectedId && selectedPageId === page.id) {
        const sel = page.annotations.find((a) => a.id === selectedId);
        if (sel) {
          const cx = sel.x + sel.width / 2;
          const cy = sel.y + sel.height / 2;
          const angle = Math.atan2(coords.y - cy, coords.x - cx);
          const delta = angle - rotateStart;
          updatePage(page.id, (p) => ({
            ...p,
            annotations: p.annotations.map((a) =>
              a.id === selectedId ? { ...a, rotation: a.rotation + delta } : a
            ),
          }));
          setRotateStart(angle);
        }
      } else if (isDrawing && selectedPageId === page.id) {
        if (tool === "rectangle" || tool === "circle" || tool === "whiteout") {
          if (shapeStart) {
            setTempShape({
              x: Math.min(shapeStart.x, coords.x),
              y: Math.min(shapeStart.y, coords.y),
              w: Math.abs(coords.x - shapeStart.x),
              h: Math.abs(coords.y - shapeStart.y),
            });
          }
        } else if (tool === "draw") {
          setCurrentPath((prev) => [...prev, coords]);
        }
      }
    };

    const handleMouseUp = () => {
      if (isDragging || isResizing || isRotating) {
        setHistory((h) => [...h.slice(-30), pages]);
        setRedoStack([]);
      }
      setIsDragging(false);
      setIsResizing(false);
      setIsRotating(false);

      if (isDrawing && selectedPageId === page.id) {
        if (tool === "rectangle" || tool === "circle" || tool === "whiteout") {
          if (tempShape && tempShape.w > 5 && tempShape.h > 5) {
            const newAnn: Annotation = {
              id: Date.now().toString(),
              type: tool,
              x: tempShape.x, y: tempShape.y,
              width: tempShape.w, height: tempShape.h,
              rotation: 0,
              color: tool === "whiteout" ? "#ffffff" : drawColor,
              fillColor: tool === "whiteout" ? "#ffffff" : "transparent",
              fontSize, strokeWidth,
            };
            const newPages = pages.map((p) =>
              p.id === page.id ? { ...p, annotations: [...p.annotations, newAnn] } : p
            );
            pushHistory(newPages);
            setSelectedId(newAnn.id);
          }
          setShapeStart(null);
          setTempShape(null);
        } else if (tool === "draw") {
          if (currentPath.length > 2) {
            // Compute proper bounding box for the freehand path
            const bbox = computeBBox(currentPath);
            // Add padding so handles don't overlap the line
            const pad = (strokeWidth || 2) + 4;
            const newAnn: Annotation = {
              id: Date.now().toString(),
              type: "draw",
              x: bbox.x - pad,
              y: bbox.y - pad,
              width: bbox.width + pad * 2,
              height: bbox.height + pad * 2,
              rotation: 0,
              points: currentPath,
              color: drawColor,
              fontSize,
              fillColor: "transparent",
              strokeWidth,
            };
            const newPages = pages.map((p) =>
              p.id === page.id ? { ...p, annotations: [...p.annotations, newAnn] } : p
            );
            pushHistory(newPages);
            setSelectedId(newAnn.id);
          }
          setCurrentPath([]);
        }
        setIsDrawing(false);
      }
    };

    return (
      <div className="flex flex-col items-center space-y-2">
        <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Page {pages.indexOf(page) + 1}</span>
        <div
          ref={containerRef}
          className="relative bg-white shadow-lg"
          style={{ width: page.width, height: page.height }}
        >
          <img
            src={page.originalImage}
            alt={`Page ${pages.indexOf(page) + 1}`}
            className="absolute top-0 left-0 w-full h-full object-contain pointer-events-none select-none"
            draggable={false}
          />
          <canvas
            ref={canvasRef}
            width={page.width}
            height={page.height}
            className="absolute top-0 left-0 pointer-events-auto"
            style={{ cursor: tool === "select" ? (selectedId ? "move" : "default") : "crosshair" }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          />
          {textInput && textInput.pageId === page.id && (
            <div
              className="absolute z-20"
              style={{ left: textInput.x, top: textInput.y }}
              onMouseDown={(e) => e.stopPropagation()}
            >
              <input
                autoFocus
                value={textInput.value}
                onChange={(e) => setTextInput({ ...textInput, value: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && textInput.value.trim()) {
                    const newAnn: Annotation = {
                      id: Date.now().toString(), type: "text",
                      x: textInput.x, y: textInput.y,
                      width: 100, height: fontSize * 1.2, rotation: 0,
                      text: textInput.value,
                      color: textColor, fillColor: "transparent",
                      fontSize, strokeWidth: 0,
                    };
                    const newPages = pages.map((p) =>
                      p.id === page.id ? { ...p, annotations: [...p.annotations, newAnn] } : p
                    );
                    pushHistory(newPages);
                    setSelectedId(newAnn.id);
                    setTextInput(null);
                  } else if (e.key === "Escape") {
                    setTextInput(null);
                  }
                }}
                className="bg-white border-2 border-indigo-500 shadow-lg px-2 py-1 outline-none"
                style={{ fontSize, color: textColor, minWidth: 150 }}
                placeholder="Type and press Enter..."
              />
              <div className="flex space-x-1 mt-1">
                <button
                  onClick={() => {
                    if (textInput.value.trim()) {
                      const newAnn: Annotation = {
                        id: Date.now().toString(), type: "text",
                        x: textInput.x, y: textInput.y,
                        width: 100, height: fontSize * 1.2, rotation: 0,
                        text: textInput.value,
                        color: textColor, fillColor: "transparent",
                        fontSize, strokeWidth: 0,
                      };
                      const newPages = pages.map((p) =>
                        p.id === page.id ? { ...p, annotations: [...p.annotations, newAnn] } : p
                      );
                      pushHistory(newPages);
                      setSelectedId(newAnn.id);
                    }
                    setTextInput(null);
                  }}
                  className="bg-indigo-600 text-white text-xs px-2 py-1 rounded"
                >
                  Save
                </button>
                <button
                  onClick={() => setTextInput(null)}
                  className="bg-gray-300 text-gray-700 text-xs px-2 py-1 rounded"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  // ---------- Page management ----------
  const deletePage = (pageId: string) => {
    if (pages.length <= 1) { alert("Cannot delete the last page."); return; }
    pushHistory(pages.filter((p) => p.id !== pageId));
    if (selectedPageId === pageId) setSelectedId(null);
  };

  const addImageAsPage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const imageData = ev.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const a4W = 595, a4H = 842;
        const scale = Math.min((a4W - 40) / img.width, (a4H - 40) / img.height, 1);
        const newPage: PageData = {
          id: `page-img-${Date.now()}`,
          width: a4W, height: a4H,
          originalImage: imageData,
          annotations: [],
          sourceType: "image",
          imageData,
        };
        pushHistory([...pages, newPage]);
      };
      img.src = imageData;
    };
    reader.readAsDataURL(f);
    e.target.value = "";
  };

  const addPdfPages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    try {
      const newPages = await loadPdfPages(f);
      const marked = newPages.map((p) => ({ ...p, sourceType: "pdf" as const }));
      pushHistory([...pages, ...marked]);
    } catch (err) {
      console.error(err);
      alert("Failed to load PDF pages.");
    }
    e.target.value = "";
  };

  const movePage = (pageId: string, direction: "up" | "down") => {
    const idx = pages.findIndex((p) => p.id === pageId);
    if (idx < 0) return;
    if (direction === "up" && idx === 0) return;
    if (direction === "down" && idx === pages.length - 1) return;
    const newPages = [...pages];
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    [newPages[idx], newPages[swapIdx]] = [newPages[swapIdx], newPages[idx]];
    pushHistory(newPages);
  };

  const selectedPage = pages.find((p) => p.id === selectedPageId);
  const selectedAnnotation = selectedPage?.annotations.find((a) => a.id === selectedId);

  const updateSelected = (updates: Partial<Annotation>) => {
    if (!selectedId || !selectedPageId) return;
    updatePage(selectedPageId, (p) => ({
      ...p,
      annotations: p.annotations.map((a) => (a.id === selectedId ? { ...a, ...updates } : a)),
    }));
  };

  const deleteSelected = () => {
    if (!selectedId || !selectedPageId) return;
    const newPages = pages.map((p) =>
      p.id === selectedPageId ? { ...p, annotations: p.annotations.filter((a) => a.id !== selectedId) } : p
    );
    pushHistory(newPages);
    setSelectedId(null);
  };

  // ---------- Save ----------
  const applyAnnotations = async (pdfDoc: PDFDocument, page: any, annotations: Annotation[], font: any, pageHeight: number) => {
    for (const ann of annotations) {
      const pdfY = pageHeight - ann.y;
      const r = parseInt((ann.color || "#000000").slice(1, 3), 16) / 255;
      const g = parseInt((ann.color || "#000000").slice(3, 5), 16) / 255;
      const b = parseInt((ann.color || "#000000").slice(5, 7), 16) / 255;

      if (ann.type === "text" && ann.text) {
        page.drawText(ann.text, { x: ann.x, y: pdfY - ann.height, size: ann.fontSize, font, color: rgb(r, g, b) });
      } else if (ann.type === "rectangle" || ann.type === "whiteout") {
        const fr = parseInt((ann.fillColor || "#ffffff").slice(1, 3), 16) / 255;
        const fg = parseInt((ann.fillColor || "#ffffff").slice(3, 5), 16) / 255;
        const fb = parseInt((ann.fillColor || "#ffffff").slice(5, 7), 16) / 255;
        page.drawRectangle({
          x: ann.x, y: pdfY - ann.height, width: ann.width, height: ann.height,
          color: rgb(fr, fg, fb), borderColor: rgb(r, g, b), borderWidth: ann.strokeWidth,
        });
      } else if (ann.type === "circle") {
        const fr = parseInt((ann.fillColor || "#ffffff").slice(1, 3), 16) / 255;
        const fg = parseInt((ann.fillColor || "#ffffff").slice(3, 5), 16) / 255;
        const fb = parseInt((ann.fillColor || "#ffffff").slice(5, 7), 16) / 255;
        page.drawEllipse({
          x: ann.x + ann.width / 2, y: pdfY - ann.height / 2,
          xScale: ann.width / 2, yScale: ann.height / 2,
          color: rgb(fr, fg, fb), borderColor: rgb(r, g, b), borderWidth: ann.strokeWidth,
        });
      } else if (ann.type === "draw" && ann.points && ann.points.length > 1) {
        for (let i = 0; i < ann.points.length - 1; i++) {
          page.drawLine({
            start: { x: ann.points[i].x, y: pageHeight - ann.points[i].y },
            end: { x: ann.points[i + 1].x, y: pageHeight - ann.points[i + 1].y },
            color: rgb(r, g, b), thickness: ann.strokeWidth,
          });
        }
      } else if (ann.type === "image" && ann.imageData) {
        const imageBytes = Uint8Array.from(atob(ann.imageData.split(",")[1]), (c) => c.charCodeAt(0));
        const image = ann.imageData.includes("image/png") ? await pdfDoc.embedPng(imageBytes) : await pdfDoc.embedJpg(imageBytes);
        page.drawImage(image, { x: ann.x, y: pdfY - ann.height, width: ann.width, height: ann.height });
      }
    }
  };

  const handleSave = async () => {
    if (!file || pages.length === 0) return;
    if (!enforce(1)) return;
    setIsProcessing(true); setDownloadUrl(null);
    try {
      const originalBuffer = await file.arrayBuffer();
      const originalPdf = await PDFDocument.load(originalBuffer);
      const newPdf = await PDFDocument.create();
      const font = await newPdf.embedFont(StandardFonts.Helvetica);

      const copiedPageIndices = originalPdf.getPageIndices();
      const copiedPages = await newPdf.copyPages(originalPdf, copiedPageIndices);
      copiedPages.forEach((p) => newPdf.addPage(p));

      for (let i = 0; i < pages.length; i++) {
        const pageData = pages[i];
        if (pageData.sourceType === "image" && pageData.imageData) {
          newPdf.removePage(i);
          const imageBytes = Uint8Array.from(atob(pageData.imageData.split(",")[1]), (c) => c.charCodeAt(0));
          const image = pageData.imageData.includes("image/png")
            ? await newPdf.embedPng(imageBytes)
            : await newPdf.embedJpg(imageBytes);
          const newPage = newPdf.addPage([pageData.width, pageData.height]);
          newPage.drawImage(image, { x: 0, y: 0, width: pageData.width, height: pageData.height });
          await applyAnnotations(newPdf, newPage, pageData.annotations, font, pageData.height);
        } else {
          const pdfPage = newPdf.getPage(i);
          await applyAnnotations(newPdf, pdfPage, pageData.annotations, font, pageData.height);
        }
      }

      const pdfBytes = await newPdf.save();
      setDownloadUrl(URL.createObjectURL(new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" })));
      consume(1);
    } catch (error) { console.error(error); alert("Failed to save."); } finally { setIsProcessing(false); }
  };

  const reset = () => {
    setFile(null); setDownloadUrl(null); setPages([]); setSelectedId(null);
    setSelectedPageId(null); setHistory([]); setRedoStack([]); setTextInput(null);
  };

  if (downloadUrl) {
    return (
      <div className="max-w-md mx-auto p-6 mt-10">
        <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm text-center space-y-4">
          <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center"><CheckCircle2 className="w-8 h-8 text-green-600" /></div>
          <h2 className="text-2xl font-bold text-gray-800">PDF Edited Successfully!</h2>
          <div className="flex flex-col space-y-3 pt-2">
            <a href={downloadUrl} download={`edited-${file?.name || "document.pdf"}`} className="flex items-center justify-center space-x-2 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-lg"><Download className="w-5 h-5" /><span>Download Edited PDF</span></a>
            <button onClick={reset} className="flex items-center justify-center space-x-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 px-6 rounded-lg"><Upload className="w-5 h-5" /><span>Edit Another</span></button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 w-full">
      <h1 className="text-3xl font-bold text-center text-gray-800">Edit PDF</h1>
      <p className="text-center text-gray-500">Multi-page editor. Add text, images, shapes, draw, whiteout. Manage pages.</p>

      {!file && (
        <div {...getRootProps()} className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors max-w-3xl mx-auto ${isDragActive ? "border-indigo-500 bg-indigo-50" : "border-gray-300 hover:border-indigo-400"}`}>
          <input {...getInputProps()} />
          <Upload className="w-10 h-10 mx-auto text-gray-400 mb-2" />
          <p className="text-base font-medium text-gray-700">{isDragActive ? "Drop PDF here..." : "Drag & drop a PDF here"}</p>
        </div>
      )}

      {file && (
        <div className="flex flex-col lg:flex-row gap-4 w-full">
          {/* Left: Tools */}
          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-3 lg:w-64 flex-shrink-0">
            <h3 className="text-sm font-bold text-gray-700 mb-2">Tools</h3>
            {[
              { id: "select", icon: MousePointer, label: "Select / Move" },
              { id: "text", icon: Type, label: "Add Text" },
              { id: "image", icon: ImageIcon, label: "Add Image" },
              { id: "rectangle", icon: Square, label: "Rectangle" },
              { id: "circle", icon: Circle, label: "Circle" },
              { id: "draw", icon: Pencil, label: "Freehand Draw" },
              { id: "whiteout", icon: Eraser, label: "Whiteout" },
            ].map((t) => (
              <button key={t.id} onClick={() => { setTool(t.id as Tool); setSelectedId(null); setTextInput(null); }}
                className={`w-full flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${tool === t.id ? "bg-indigo-600 text-white" : "bg-gray-50 text-gray-700 hover:bg-gray-100"}`}>
                <t.icon className="w-4 h-4" /><span>{t.label}</span>
              </button>
            ))}

            {(tool === "draw" || tool === "rectangle" || tool === "circle") && (
              <div className="space-y-2 pt-2 border-t">
                <label className="text-xs font-medium text-gray-700 flex items-center space-x-1"><Palette className="w-3 h-3" /><span>Stroke Color</span></label>
                <input type="color" value={drawColor} onChange={(e) => setDrawColor(e.target.value)} className="w-full h-10 rounded border border-gray-300 cursor-pointer" />
                <label className="text-xs font-medium text-gray-700">Stroke Width: {strokeWidth}px</label>
                <input type="range" min="1" max="20" value={strokeWidth} onChange={(e) => setStrokeWidth(Number(e.target.value))} className="w-full accent-indigo-600" />
              </div>
            )}
            {tool === "text" && (
              <div className="space-y-2 pt-2 border-t">
                <label className="text-xs font-medium text-gray-700">Text Color</label>
                <input type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} className="w-full h-10 rounded border border-gray-300 cursor-pointer" />
                <label className="text-xs font-medium text-gray-700">Font Size: {fontSize}px</label>
                <input type="range" min="8" max="72" value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-full accent-indigo-600" />
              </div>
            )}

            <div className="border-t pt-2 space-y-2">
              <div className="flex space-x-2">
                <button onClick={handleUndo} disabled={history.length === 0} className="flex-1 flex items-center justify-center space-x-1 px-2 py-2 rounded-lg text-sm font-medium bg-gray-50 text-gray-700 hover:bg-gray-100 disabled:opacity-40">
                  <Undo2 className="w-4 h-4" /><span>Undo</span>
                </button>
                <button onClick={handleRedo} disabled={redoStack.length === 0} className="flex-1 flex items-center justify-center space-x-1 px-2 py-2 rounded-lg text-sm font-medium bg-gray-50 text-gray-700 hover:bg-gray-100 disabled:opacity-40">
                  <Redo2 className="w-4 h-4" /><span>Redo</span>
                </button>
              </div>
              {selectedId && (
                <button onClick={deleteSelected} className="w-full flex items-center justify-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium bg-red-50 text-red-700 hover:bg-red-100">
                  <Trash2 className="w-4 h-4" /><span>Delete Selected</span>
                </button>
              )}
            </div>
          </div>

          {/* Center: All pages (full width) */}
          <div className="flex-grow bg-gray-100 p-4 rounded-xl border border-gray-200 flex flex-col items-center space-y-8 min-h-[600px] overflow-x-auto">
            {pages.map((page) => (
              <PageCanvas key={page.id} page={page} />
            ))}
          </div>

          {/* Right: Page management + Properties */}
          <div className="space-y-4 lg:w-72 flex-shrink-0">
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-gray-700 flex items-center space-x-2"><FileText className="w-4 h-4" /><span>Pages ({pages.length})</span></h3>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {pages.map((page, idx) => (
                  <div key={page.id} className={`flex items-center space-x-2 p-2 rounded-lg border ${selectedPageId === page.id ? "border-indigo-500 bg-indigo-50" : "border-gray-200"}`}>
                    <button onClick={() => setSelectedPageId(page.id)} className="flex-1 text-left text-xs font-medium text-gray-700 truncate">
                      Page {idx + 1}
                    </button>
                    <div className="flex space-x-1">
                      <button onClick={() => movePage(page.id, "up")} disabled={idx === 0} className="text-gray-500 hover:text-indigo-600 disabled:opacity-30 text-xs">↑</button>
                      <button onClick={() => movePage(page.id, "down")} disabled={idx === pages.length - 1} className="text-gray-500 hover:text-indigo-600 disabled:opacity-30 text-xs">↓</button>
                      <button onClick={() => deletePage(page.id)} className="text-red-500 hover:text-red-700 text-xs">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="border-t pt-2 space-y-2">
                <button onClick={() => fileInputRef.current?.click()} className="w-full flex items-center justify-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium bg-green-50 text-green-700 hover:bg-green-100">
                  <Plus className="w-4 h-4" /><span>Add Image as Page</span>
                </button>
                <button onClick={() => pdfInputRef.current?.click()} className="w-full flex items-center justify-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium bg-blue-50 text-blue-700 hover:bg-blue-100">
                  <FileText className="w-4 h-4" /><span>Add PDF Pages</span>
                </button>
              </div>
            </div>

            {selectedAnnotation && (
              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-3">
                <h3 className="text-sm font-bold text-gray-700 flex items-center space-x-2"><Palette className="w-4 h-4" /><span>Properties</span></h3>
                <p className="text-xs text-gray-500 uppercase font-bold">{selectedAnnotation.type}</p>

                {(selectedAnnotation.type === "text" || selectedAnnotation.type === "rectangle" || selectedAnnotation.type === "circle" || selectedAnnotation.type === "draw") && (
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-700">Stroke Color</label>
                    <input type="color" value={selectedAnnotation.color} onChange={(e) => updateSelected({ color: e.target.value })} className="w-full h-10 rounded border border-gray-300 cursor-pointer" />
                  </div>
                )}
                {(selectedAnnotation.type === "rectangle" || selectedAnnotation.type === "circle" || selectedAnnotation.type === "whiteout") && (
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-700">Fill Color</label>
                    <input type="color" value={selectedAnnotation.fillColor === "transparent" ? "#ffffff" : selectedAnnotation.fillColor} onChange={(e) => updateSelected({ fillColor: e.target.value })} className="w-full h-10 rounded border border-gray-300 cursor-pointer" />
                  </div>
                )}
                {selectedAnnotation.type === "text" && (
                  <>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-gray-700">Font Size: {selectedAnnotation.fontSize}px</label>
                      <input type="range" min="8" max="72" value={selectedAnnotation.fontSize} onChange={(e) => updateSelected({ fontSize: Number(e.target.value) })} className="w-full accent-indigo-600" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-gray-700">Edit Text</label>
                      <textarea value={selectedAnnotation.text || ""} onChange={(e) => updateSelected({ text: e.target.value })} className="w-full p-2 border border-gray-300 rounded text-sm" rows={3} />
                    </div>
                  </>
                )}
                {(selectedAnnotation.type === "rectangle" || selectedAnnotation.type === "circle" || selectedAnnotation.type === "draw") && (
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-700">Stroke Width: {selectedAnnotation.strokeWidth}px</label>
                    <input type="range" min="1" max="20" value={selectedAnnotation.strokeWidth} onChange={(e) => updateSelected({ strokeWidth: Number(e.target.value) })} className="w-full accent-indigo-600" />
                  </div>
                )}
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-700 flex items-center space-x-1"><RotateCw className="w-3 h-3" /><span>Rotation: {Math.round((selectedAnnotation.rotation * 180) / Math.PI)}°</span></label>
                  <input type="range" min="-180" max="180" value={Math.round((selectedAnnotation.rotation * 180) / Math.PI)} onChange={(e) => updateSelected({ rotation: (Number(e.target.value) * Math.PI) / 180 })} className="w-full accent-indigo-600" />
                </div>
              </div>
            )}

            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-3">
              <button onClick={handleSave} disabled={isProcessing || pages.length === 0}
                className="w-full flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white font-semibold py-3 rounded-lg transition-all">
                {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
                <span>{isProcessing ? "Saving..." : "Save PDF"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <input ref={fileInputRef} type="file" accept="image/png,image/jpeg" className="hidden" onChange={addImageAsPage} />
      <input ref={pdfInputRef} type="file" accept="application/pdf" className="hidden" onChange={addPdfPages} />
    </div>
  );
}