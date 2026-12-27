import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { FULL_SIZE } from "../components/workspace/Zoom";
import { useSize } from "./useSize";

type Sized = { id: string; width: number; height: number };

type Options = {
  /** Fits whole pages instead of their width, to see where something sits on the page. */
  wholePages?: boolean;
  /** Leaves room for something as large next to the page, where the window is wide enough. */
  sideBySide?: boolean;
};

/** Between the two, in pixels. */
export const SIDE_GAP = 72;
/** Above the two, for their names. */
const NAMES_HEIGHT = 40;

/** Zoom, scrolling and the current page of a document whose pages sit below each other. */
export function useDocumentView<T extends Sized>(pages: T[], { wholePages = false, sideBySide = false }: Options = {}) {
  const stage = useRef<HTMLDivElement>(null);
  const [measureStage, stageSize] = useSize<HTMLDivElement>();
  const attach = useCallback((element: HTMLDivElement | null) => {
    stage.current = element;
    return measureStage(element);
  }, [measureStage]);
  const [zoom, setZoom] = useState<number | null>(null);
  const [currentId, setCurrentId] = useState("");

  // Without a chosen zoom, every page fills the width, so one wide page doesn't shrink the others.
  const hasPair = sideBySide && stageSize.width >= 460;
  const edges = stageSize.width - (stageSize.width < 700 ? 24 : 64);
  const room = hasPair ? (edges - SIDE_GAP) / 2 : edges;
  const spareHeight = 24 + (sideBySide ? NAMES_HEIGHT : 0);
  const fitOf = (page: Sized) => Math.max(0.1, Math.min(
    room / page.width, FULL_SIZE * 1.25, wholePages ? (stageSize.height - spareHeight) / page.height : Infinity,
  ));
  const scaleOf = (page: Sized) => (zoom === null ? fitOf(page) : zoom * FULL_SIZE);
  const scale = pages.length > 0 && stageSize.width > 0 ? scaleOf(pages[0]) : 0;

  // Keeps the same part of the document in view while zooming.
  const lastScale = useRef(0);
  useLayoutEffect(() => {
    if (stage.current && lastScale.current > 0) stage.current.scrollTop *= scale / lastScale.current;
    lastScale.current = scale;
  }, [scale]);

  const pageElement = (id: string) => stage.current?.querySelector<HTMLElement>(`[data-page="${id}"]`);

  const followScroll = () => {
    const { top, height } = stage.current!.getBoundingClientRect();
    const middle = top + height / 2;
    const inView = pages.find((page) => (pageElement(page.id)?.getBoundingClientRect().bottom ?? 0) > middle) ?? pages[pages.length - 1];
    if (inView && inView.id !== currentId) setCurrentId(inView.id);
  };

  const showPage = (id: string) => {
    setCurrentId(id);
    pageElement(id)?.scrollIntoView({ block: "start" });
  };

  const focus = useCallback(() => stage.current?.focus({ preventScroll: true }), []);
  const position = Math.max(0, pages.findIndex((page) => page.id === currentId));

  return {
    attach, followScroll, showPage, focus, zoom, setZoom, fitOf, scaleOf,
    /** False until the size of the window is known. */
    ready: scale > 0,
    hasPair, position, currentPage: pages[position] as T | undefined, setCurrentId,
  };
}
