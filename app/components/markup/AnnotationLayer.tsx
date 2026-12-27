import { useEffect, useRef, useState } from "react";
import type { Annotation } from "../../lib/pdf/edit.ts";
import { boxFromPoints, type Point } from "../../lib/pdf/geometry.ts";
import { drawAnnotation, drawPendingPath, drawPendingShape, drawSelection } from "./drawing";

// Phones refuse to draw canvases much larger than this.
const MAX_PIXELS = 12_000_000;

/** What the pointer is making right now, before it is let go. */
export type Pending =
  | { kind: "shape"; from: Point; to: Point; round: boolean }
  | { kind: "path"; points: Point[]; color: string; strokeWidth: number };

type AnnotationLayerProps = {
  page: { width: number; height: number };
  annotations: Annotation[];
  /** Pixels on screen for each page point. */
  scale: number;
  selected?: Annotation;
  pending?: Pending | null;
};

/** Draws a page's changes on top of it, sharp at every zoom. */
export default function AnnotationLayer({ page, annotations, scale, selected, pending }: AnnotationLayerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [picturesReady, setPicturesReady] = useState(0);
  const { width, height } = page;

  useEffect(() => {
    const canvas = canvasRef.current!;
    const context = canvas.getContext("2d")!;
    const sharpness = Math.min(scale * window.devicePixelRatio, Math.sqrt(MAX_PIXELS / (width * height)));
    // Setting the size also clears the canvas.
    canvas.width = Math.round(width * sharpness);
    canvas.height = Math.round(height * sharpness);
    context.scale(sharpness, sharpness);

    annotations.forEach((annotation) => drawAnnotation(context, annotation, () => setPicturesReady((ready) => ready + 1)));
    if (pending?.kind === "shape") drawPendingShape(context, boxFromPoints(pending.from, pending.to), pending.round, 1 / scale);
    if (pending?.kind === "path") drawPendingPath(context, pending.points, pending.color, pending.strokeWidth);
    if (selected) drawSelection(context, selected, 1 / scale);
  }, [width, height, annotations, scale, selected, pending, picturesReady]);

  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 size-full" />;
}
