"use client";

import { memo, useEffect, useRef, useState, type PointerEvent } from "react";
import PageStage, { pagePoint } from "../components/PageStage";
import { measureText } from "../lib/browser";
import type { Annotation, AnnotationType } from "../lib/pdf/edit.ts";
import { boxFromPoints, centerOf, type Point } from "../lib/pdf/geometry.ts";
import {
  drawAnnotation, drawPendingPath, drawPendingShape, drawSelection, hitTest, resize, type Hit,
} from "./drawing";
import type { EditorPage } from "./editorState";

export type Tool = "select" | AnnotationType;
export type ToolStyle = { drawColor: string; textColor: string; fontSize: number; strokeWidth: number };

type Props = {
  page: EditorPage;
  number: number;
  tool: Tool;
  toolStyle: ToolStyle;
  selectedId: string | null;
  onSelect: (pageId: string, annotationId: string | null) => void;
  onAdd: (pageId: string, annotation: Annotation) => void;
  onReplace: (pageId: string, annotation: Annotation) => void;
  onPickImage: (pageId: string, point: Point) => void;
};

type Action =
  | { kind: "edit"; hit: Hit; from: Point; start: Annotation }
  | { kind: "shape"; from: Point }
  | { kind: "path" };

const SHAPES: Tool[] = ["rectangle", "circle", "cover"];

function PageCanvas({ page, number, tool, toolStyle, selectedId, onSelect, onAdd, onReplace, onPickImage }: Props) {
  const { drawColor, textColor, fontSize, strokeWidth } = toolStyle;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const action = useRef<Action | null>(null);
  // Unfinished work stays in this component, so other pages don't redraw while the pointer moves
  const [draft, setDraft] = useState<Annotation | null>(null);
  const [shapeEnd, setShapeEnd] = useState<{ from: Point; to: Point } | null>(null);
  const [path, setPath] = useState<Point[]>([]);
  const [textInput, setTextInput] = useState<(Point & { value: string }) | null>(null);
  const [picturesReady, setPicturesReady] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d")!;
    context.clearRect(0, 0, canvas.width, canvas.height);
    const shown = page.annotations.map((a) => (a.id === draft?.id ? draft : a));
    shown.forEach((a) => drawAnnotation(context, a, () => setPicturesReady((count) => count + 1)));
    if (shapeEnd) drawPendingShape(context, boxFromPoints(shapeEnd.from, shapeEnd.to), tool === "circle");
    drawPendingPath(context, path, drawColor, strokeWidth);
    const selected = shown.find((a) => a.id === selectedId);
    if (selected) drawSelection(context, selected);
  }, [page, draft, shapeEnd, path, tool, drawColor, strokeWidth, selectedId, picturesReady]);

  const create = (values: Partial<Annotation> & Pick<Annotation, "type" | "x" | "y" | "width" | "height">) =>
    onAdd(page.id, {
      id: crypto.randomUUID(), rotation: 0, color: drawColor, fillColor: "transparent", fontSize, strokeWidth, ...values,
    });

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const point = pagePoint(event, event.currentTarget, page.width);
    if (tool === "text") {
      event.preventDefault(); // Keeps the focus on the new text field
      setTextInput({ ...point, value: "" });
      return;
    }
    if (tool === "image") {
      onPickImage(page.id, point);
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);

    if (tool === "draw") {
      action.current = { kind: "path" };
      setPath([point]);
      return;
    }
    if (SHAPES.includes(tool)) {
      action.current = { kind: "shape", from: point };
      return;
    }
    const topFirst = [...page.annotations].reverse();
    const selected = topFirst.find((a) => a.id === selectedId);
    const selectedHit = selected && hitTest(point, selected, true);
    const target = selectedHit ? selected : topFirst.find((a) => hitTest(point, a, false));
    onSelect(page.id, target?.id ?? null);
    if (target) action.current = { kind: "edit", hit: selectedHit || "body", from: point, start: target };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const current = action.current;
    if (!current) return;
    const point = pagePoint(event, event.currentTarget, page.width);
    if (current.kind === "path") {
      setPath((points) => [...points, point]);
    } else if (current.kind === "shape") {
      setShapeEnd({ from: current.from, to: point });
    } else {
      const { hit, from, start } = current;
      if (hit === "rotate") {
        const center = centerOf(start);
        const angle = (p: Point) => Math.atan2(p.y - center.y, p.x - center.x);
        setDraft({ ...start, rotation: start.rotation + angle(point) - angle(from) });
      } else if (hit === "body") {
        setDraft({ ...start, x: start.x + point.x - from.x, y: start.y + point.y - from.y });
      } else {
        setDraft(resize(start, hit.replace("resize-", ""), from, point));
      }
    }
  };

  const stop = () => {
    action.current = null;
    setDraft(null);
    setShapeEnd(null);
    setPath([]);
  };

  const handlePointerUp = () => {
    const current = action.current;
    if (current?.kind === "edit" && draft) onReplace(page.id, draft);
    if (current?.kind === "shape" && shapeEnd && tool !== "select") {
      const box = boxFromPoints(shapeEnd.from, shapeEnd.to);
      if (box.width > 5 && box.height > 5) {
        create({
          type: tool, ...box,
          ...(tool === "cover" && { color: "#ffffff", fillColor: "#ffffff", strokeWidth: 0 }),
        });
      }
    }
    if (current?.kind === "path" && path.length > 1) {
      const pad = strokeWidth + 4; // Keeps the handles off the line
      const xs = path.map((p) => p.x);
      const ys = path.map((p) => p.y);
      const x = Math.min(...xs) - pad;
      const y = Math.min(...ys) - pad;
      const width = Math.max(...xs) + pad - x;
      const height = Math.max(...ys) + pad - y;
      create({
        type: "draw", x, y, width, height,
        points: path.map((p) => ({ x: (p.x - x) / width, y: (p.y - y) / height })),
      });
    }
    stop();
  };

  const saveText = () => {
    if (textInput?.value.trim()) {
      create({
        type: "text", x: textInput.x, y: textInput.y, ...measureText(textInput.value, fontSize),
        text: textInput.value, color: textColor, strokeWidth: 0,
      });
    }
    setTextInput(null);
  };

  // A page can still be scrolled by touch while nothing on it is being edited
  const scrollable = tool === "select" && !selectedId;

  return (
    <div className="w-full flex flex-col items-center space-y-2">
      <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Page {number}</span>
      <PageStage
        width={page.width}
        height={page.height}
        src={page.url}
        label={`Page ${number}`}
        style={{
          cursor: tool === "select" ? (selectedId ? "move" : "default") : "crosshair",
          touchAction: scrollable ? "auto" : "none",
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={stop}
      >
        <canvas ref={canvasRef} width={page.width} height={page.height} className="absolute inset-0 pointer-events-none" />
        {tool === "text" && textInput && (
          <div
            className="absolute z-20"
            style={{ left: textInput.x, top: textInput.y }}
            onPointerDown={(event) => event.stopPropagation()}
          >
            <input
              autoFocus
              aria-label="New text"
              value={textInput.value}
              onChange={(event) => setTextInput({ ...textInput, value: event.target.value })}
              onKeyDown={(event) => {
                if (event.key === "Enter") saveText();
                if (event.key === "Escape") setTextInput(null);
              }}
              className="bg-white border-2 border-indigo-500 shadow-lg px-2 py-1 outline-none"
              style={{ fontSize, color: textColor, minWidth: 150 }}
              placeholder="Type and press Enter..."
            />
            <div className="flex space-x-1 mt-1">
              <button onClick={saveText} className="bg-indigo-600 text-white text-xs px-2 py-1 rounded">Save</button>
              <button onClick={() => setTextInput(null)} className="bg-gray-300 text-gray-700 text-xs px-2 py-1 rounded">Cancel</button>
            </div>
          </div>
        )}
      </PageStage>
    </div>
  );
}

export default memo(PageCanvas);
