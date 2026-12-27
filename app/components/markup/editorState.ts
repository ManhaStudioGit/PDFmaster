import type { Annotation, EditedPage } from "../../lib/pdf/edit.ts";
import type { PagePreview } from "../../lib/pdfjs";

export type EditorPage = EditedPage & {
  id: string;
  /** How a page made from a picture looks. PDF pages are drawn from their file. */
  picture?: PagePreview;
};

type EditorState = {
  pages: EditorPage[];
  past: EditorPage[][];
  future: EditorPage[][];
  /** Names the last change, so dragging one slider becomes a single undo step. */
  lastKey: string | null;
};

type EditorAction =
  | { type: "load"; pages: EditorPage[] }
  | { type: "change"; update: (pages: EditorPage[]) => EditorPage[]; key?: string }
  | { type: "undo" }
  | { type: "redo" };

const MAX_STEPS = 30;

export const EMPTY_EDITOR: EditorState = { pages: [], past: [], future: [], lastKey: null };

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  const { pages, past, future } = state;
  switch (action.type) {
    case "load":
      return { ...EMPTY_EDITOR, pages: action.pages };
    case "change": {
      const next = action.update(pages);
      if (next === pages) return state;
      const sameChange = action.key !== undefined && action.key === state.lastKey;
      return {
        pages: next,
        past: sameChange ? past : [...past, pages].slice(-MAX_STEPS),
        future: [],
        lastKey: action.key ?? null,
      };
    }
    case "undo":
      if (past.length === 0) return state;
      return { pages: past[past.length - 1], past: past.slice(0, -1), future: [...future, pages], lastKey: null };
    case "redo":
      if (future.length === 0) return state;
      return { pages: future[future.length - 1], past: [...past, pages], future: future.slice(0, -1), lastKey: null };
  }
}

export function withAnnotations(pageId: string, update: (annotations: Annotation[]) => Annotation[]) {
  return (pages: EditorPage[]) =>
    pages.map((page) => (page.id === pageId ? { ...page, annotations: update(page.annotations) } : page));
}
