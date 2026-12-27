import { BringToFront, Copy, Trash2 } from "lucide-react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { memo, useMemo, useRef, useState, type PointerEvent } from "react";
import { IconButton } from "../ui/Button";
import { PagePicture } from "../workspace/PageFrame";
import PageView from "../workspace/PageView";
import { measureText } from "../../lib/browser";
import type { Annotation, AnnotationType } from "../../lib/pdf/edit.ts";
import { boxFromPoints, centerOf, type Point } from "../../lib/pdf/geometry.ts";
import type { PagePreview } from "../../lib/pdfjs";
import { useNear } from "../../lib/useNear";
import AnnotationLayer, { type Pending } from "./AnnotationLayer";
import { ROTATE_DISTANCE, hitTest, resize, type Hit } from "./drawing";
import type { EditorPage } from "./editorState";

export type Tool = "select" | AnnotationType;
export type ToolStyle = { drawColor: string; textColor: string; fontSize: number; strokeWidth: number };
export type SelectionAction = "duplicate" | "front" | "delete";

type PageCanvasProps = {
  page: EditorPage;
  number: number;
  /** The open file, for pages that come from a PDF. */
  pdf?: PDFDocumentProxy;
  preview?: PagePreview;
  scale: number;
  tool: Tool;
  toolStyle: ToolStyle;
  selectedId: string | null;
  onSelect: (pageId: string, annotationId: string | null) => void;
  onAdd: (pageId: string, values: NewAnnotation) => void;
  onReplace: (pageId: string, annotation: Annotation) => void;
  onPickImage: (pageId: string, point: Point) => void;
  onAction: (action: SelectionAction) => void;
  /** Buttons above the selected item, on every screen, in place of the usual ones below it. */
  itemTools?: React.ReactNode;
};

export type NewAnnotation = Partial<Annotation> & Pick<Annotation, "type" | "x" | "y" | "width" | "height">;

/** Converts a pointer position to page points, whatever size the page is shown at. */
function pagePoint(event: React.MouseEvent, page: HTMLElement, pageWidth: number): Point {
  const rect = page.getBoundingClientRect();
  const scale = pageWidth / rect.width;
  return { x: (event.clientX - rect.left) * scale, y: (event.clientY - rect.top) * scale };
}

type Action =
  | { kind: "edit"; hit: Hit; from: Point; start: Annotation }
  | { kind: "shape"; from: Point }
  | { kind: "path" };

/** The size of the buttons at the selected item, in pixels. */
const TOOLS_HEIGHT = 50;
const TOOLS_WIDTH = 140;

const isShape = (tool: Tool): tool is "rectangle" | "circle" | "cover" => ["rectangle", "circle", "cover"].includes(tool);

function PageCanvas(props: PageCanvasProps) {
  const { page, number, pdf, preview, scale, tool, toolStyle, selectedId, onSelect, onAdd, onReplace, onPickImage, onAction, itemTools } = props;
  const { drawColor, textColor, fontSize, strokeWidth } = toolStyle;
  const [watch, near] = useNear();
  const action = useRef<Action | null>(null);
  /** The browser sends a click after every drag. That one means nothing. */
  const dragged = useRef(false);
  const cancelled = useRef(false);
  // Unfinished work stays in this component, so other pages don't redraw while the pointer moves
  const [draft, setDraft] = useState<Annotation | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [text, setText] = useState<(Point & { value: string }) | null>(null);

  const unit = 1 / scale;
  const shown = useMemo(
    () => page.annotations.map((annotation) => (annotation.id === draft?.id ? draft : annotation)),
    [page.annotations, draft],
  );
  const selected = shown.find((annotation) => annotation.id === selectedId);

  const findAt = (point: Point) => {
    const topFirst = [...page.annotations].reverse();
    const current = topFirst.find((annotation) => annotation.id === selectedId);
    const currentHit = current && hitTest(point, current, true, unit);
    if (current && currentHit) return { target: current, hit: currentHit };
    const target = topFirst.find((annotation) => hitTest(point, annotation, false, unit));
    return target && { target, hit: "body" as Hit };
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    dragged.current = false;
    if (event.button !== 0 || tool === "text" || tool === "image") return;
    const point = pagePoint(event, event.currentTarget, page.width);

    if (tool === "select") {
      const found = findAt(point);
      // A finger on something new may be scrolling, so that waits for a full tap.
      if (event.pointerType !== "mouse" && found?.target.id !== selectedId) return;
      onSelect(page.id, found?.target.id ?? null);
      if (!found) return;
      action.current = { kind: "edit", hit: found.hit, from: point, start: found.target };
    } else if (tool === "draw") {
      action.current = { kind: "path" };
      setPending({ kind: "path", points: [point], color: drawColor, strokeWidth });
    } else {
      action.current = { kind: "shape", from: point };
    }
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (dragged.current) return;
    const point = pagePoint(event, event.currentTarget, page.width);
    if (tool === "text") {
      cancelled.current = false;
      setText({ ...point, value: "" });
    }
    if (tool === "image") onPickImage(page.id, point);
    const target = findAt(point)?.target.id ?? null;
    if (tool === "select" || (target && isShape(tool))) onSelect(page.id, target);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const current = action.current;
    const point = pagePoint(event, event.currentTarget, page.width);
    if (!current) {
      if (tool === "select") {
        const hit = findAt(point)?.hit;
        event.currentTarget.style.cursor = !hit ? "default" : hit === "body" ? "move" : hit === "rotate" ? "grab" : "nwse-resize";
      }
      return;
    }
    if (current.kind === "path") {
      setPending((prev) => (prev?.kind === "path" ? { ...prev, points: [...prev.points, point] } : prev));
    } else if (current.kind === "shape") {
      setPending({ kind: "shape", from: current.from, to: point, round: tool === "circle" });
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
    setPending(null);
  };

  const handlePointerUp = () => {
    dragged.current = Boolean(draft || pending);
    if (draft) onReplace(page.id, draft);
    if (pending?.kind === "shape" && isShape(tool)) {
      const box = boxFromPoints(pending.from, pending.to);
      if (box.width > 5 && box.height > 5) onAdd(page.id, { type: tool, ...box });
    }
    if (pending?.kind === "path" && pending.points.length > 1) {
      const pad = strokeWidth + 4; // Keeps the handles off the line
      const xs = pending.points.map((point) => point.x);
      const ys = pending.points.map((point) => point.y);
      const x = Math.min(...xs) - pad;
      const y = Math.min(...ys) - pad;
      const width = Math.max(...xs) + pad - x;
      const height = Math.max(...ys) + pad - y;
      onAdd(page.id, {
        type: "draw", x, y, width, height,
        points: pending.points.map((point) => ({ x: (point.x - x) / width, y: (point.y - y) / height })),
      });
    }
    stop();
  };

  const saveText = () => {
    if (text?.value.trim() && !cancelled.current) {
      onAdd(page.id, { type: "text", x: text.x, y: text.y, ...measureText(text.value, fontSize), text: text.value });
    }
    setText(null);
  };

  const drawing = tool === "draw" || isShape(tool);
  const label = `Page ${number}`;
  // Half the height of the selection as it looks after turning
  const reach = selected
    ? (Math.abs(selected.width * Math.sin(selected.rotation)) + Math.abs(selected.height * Math.cos(selected.rotation))) / 2
    : 0;
  const toolsAt = { x: 0, y: 0 };
  if (selected) {
    const middle = centerOf(selected);
    const above = (middle.y - reach) * scale - ROTATE_DISTANCE - TOOLS_HEIGHT - 14;
    // Near the edges the buttons stay on the page.
    toolsAt.x = itemTools ? Math.min(Math.max(middle.x * scale, TOOLS_WIDTH / 2), page.width * scale - TOOLS_WIDTH / 2) : middle.x * scale;
    toolsAt.y = itemTools && above > 0 ? above : (middle.y + reach) * scale + 16;
  }

  return (
    <div
      ref={watch} data-page={page.id}
      className="relative mx-auto flex-none select-none"
      style={{
        width: page.width * scale, height: page.height * scale,
        cursor: tool === "select" ? undefined : tool === "text" ? "text" : "crosshair",
        touchAction: drawing ? "none" : "manipulation",
      }}
      onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp}
      onPointerCancel={stop} onClick={handleClick}
    >
      {pdf && page.source.kind === "pdf"
        ? <PageView pdf={pdf} pageNumber={page.source.index + 1} preview={preview} size={page} scale={scale} label={label} />
        : <span role="img" aria-label={label}><PagePicture preview={page.picture} className="shadow-card" /></span>}
      {near && <AnnotationLayer page={page} annotations={shown} scale={scale} selected={selected} pending={pending} />}

      {selected && tool === "select" && (
        <>
          {/* A finger on the selection moves it. Everywhere else it scrolls. */}
          <span
            aria-hidden className="absolute touch-none"
            style={{
              left: selected.x * scale, top: selected.y * scale, width: selected.width * scale, height: selected.height * scale,
              transform: `rotate(${selected.rotation}rad)`,
            }}
          >
            <span className="absolute -inset-4 touch-none" style={{ top: -ROTATE_DISTANCE - 16 }} />
          </span>
          {!draft && (
            <div
              role="toolbar" aria-label="Selected item"
              className={`absolute z-10 flex -translate-x-1/2 cursor-default rounded-xl border border-line bg-surface p-0.5 shadow-float ${itemTools ? "" : "max-lg:hidden"}`}
              style={{ left: toolsAt.x, top: toolsAt.y }}
              onPointerDown={(event) => event.stopPropagation()} onClick={(event) => event.stopPropagation()}
            >
              {itemTools ?? (
                <>
                  <IconButton label="Duplicate" icon={Copy} onClick={() => onAction("duplicate")} />
                  <IconButton label="Bring to front" icon={BringToFront} onClick={() => onAction("front")} />
                  <IconButton label="Delete" icon={Trash2} onClick={() => onAction("delete")} className="text-danger" />
                </>
              )}
            </div>
          )}
        </>
      )}

      {text && (
        <textarea
          autoFocus aria-label="New text" placeholder="Type, then press Enter" rows={text.value.split("\n").length}
          value={text.value} onChange={(event) => setText({ ...text, value: event.target.value })}
          onBlur={saveText}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              event.currentTarget.blur();
            }
            if (event.key === "Escape") {
              cancelled.current = true;
              setText(null);
            }
          }}
          onClick={(event) => event.stopPropagation()}
          className="absolute z-20 min-w-56 resize-none rounded-md bg-white px-1.5 py-0.5 leading-[1.2] outline-2! outline-[#0f5f62]! placeholder:text-[#555a74]"
          style={{
            left: Math.min(text.x * scale, page.width * scale - 224), top: text.y * scale, color: textColor,
            // Phones zoom the whole page in when a field's letters are smaller than 16 pixels.
            fontSize: Math.max(16, fontSize * scale), fontFamily: "Helvetica, Arial, sans-serif",
          }}
        />
      )}
    </div>
  );
}

export default memo(PageCanvas);
