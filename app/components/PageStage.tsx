"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import type { Point } from "../lib/pdf/geometry.ts";

/** Converts a pointer position to page coordinates, whatever size the page is shown at. */
export function pagePoint(event: PointerEvent, page: HTMLElement, pageWidth: number): Point {
  const rect = page.getBoundingClientRect();
  const scale = pageWidth / rect.width;
  return { x: (event.clientX - rect.left) * scale, y: (event.clientY - rect.top) * scale };
}

/**
 * Shows a page and scales it down to fit narrow screens. Children are positioned in page
 * coordinates, so previews and saved files use the same numbers on every screen size.
 */
export default function PageStage({ width, height, src, label, style, children, ...handlers }: {
  width: number;
  height: number;
  src: string;
  label: string;
  style?: CSSProperties;
  children?: ReactNode;
  onPointerDown?: (event: PointerEvent<HTMLDivElement>) => void;
  onPointerMove?: (event: PointerEvent<HTMLDivElement>) => void;
  onPointerUp?: (event: PointerEvent<HTMLDivElement>) => void;
  onPointerCancel?: (event: PointerEvent<HTMLDivElement>) => void;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(width);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const observer = new ResizeObserver(([entry]) => setAvailable(entry.contentRect.width));
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  const scale = Math.min(1, available / width);

  return (
    <div ref={frameRef} className="w-full min-w-0">
      <div className="mx-auto" style={{ width: width * scale, height: height * scale }}>
        <div
          data-page
          className="relative bg-white shadow-lg select-none"
          style={{ width, height, transform: `scale(${scale})`, transformOrigin: "top left", ...style }}
          {...handlers}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- a local preview, not a web image */}
          <img src={src} alt={label} className="absolute inset-0 w-full h-full pointer-events-none" draggable={false} />
          {children}
        </div>
      </div>
    </div>
  );
}
