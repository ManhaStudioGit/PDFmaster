import { useCallback, useReducer, useState } from "react";
import { measureText } from "../../lib/browser";
import { isTyping } from "../../lib/keyboard";
import type { Annotation } from "../../lib/pdf/edit.ts";
import type { NewAnnotation, SelectionAction } from "./PageCanvas";
import { EMPTY_EDITOR, editorReducer, withAnnotations, type EditorPage } from "./editorState";

const PLAIN = { rotation: 0, color: "#000000", fillColor: "transparent", fontSize: 16, strokeWidth: 0 };

/** Items placed on pages: adding, choosing, changing and undoing. */
export function useMarkup() {
  const [{ pages, past, future }, dispatch] = useReducer(editorReducer, EMPTY_EDITOR);
  const [selection, setSelection] = useState<{ pageId: string; id: string } | null>(null);

  const load = (next: EditorPage[]) => {
    dispatch({ type: "load", pages: next });
    setSelection(null);
  };
  const changePages = (update: (all: EditorPage[]) => EditorPage[]) => dispatch({ type: "change", update });

  const select = useCallback((page: string, id: string | null) => setSelection(id ? { pageId: page, id } : null), []);

  /** Gives the id of the new item. */
  const add = useCallback((page: string, values: NewAnnotation) => {
    const item: Annotation = { ...PLAIN, id: crypto.randomUUID(), ...values };
    dispatch({ type: "change", update: withAnnotations(page, (all) => [...all, item]) });
    return item.id;
  }, []);

  const replace = useCallback((page: string, item: Annotation) => {
    dispatch({ type: "change", update: withAnnotations(page, (all) => all.map((other) => (other.id === item.id ? item : other))) });
  }, []);

  const remove = (page: string, id: string) =>
    dispatch({ type: "change", update: withAnnotations(page, (all) => all.filter((item) => item.id !== id)) });

  const act = useCallback((action: SelectionAction) => {
    if (!selection) return;
    const copyId = crypto.randomUUID();
    dispatch({
      type: "change",
      update: withAnnotations(selection.pageId, (all) => {
        const item = all.find((other) => other.id === selection.id);
        if (!item) return all;
        const others = all.filter((other) => other !== item);
        if (action === "delete") return others;
        if (action === "front") return [...others, item];
        return [...all, { ...item, id: copyId, x: item.x + 14, y: item.y + 14 }];
      }),
    });
    if (action === "duplicate") setSelection({ ...selection, id: copyId });
    if (action === "delete") setSelection(null);
  }, [selection]);

  // Undo can take the selected item away.
  const selected = pages.find((page) => page.id === selection?.pageId)?.annotations.find((item) => item.id === selection?.id);

  const changeSelected = (updates: Partial<Annotation>, key = Object.keys(updates).join()) => {
    if (!selected || !selection) return;
    const next = { ...selected, ...updates };
    if (next.type === "text") Object.assign(next, measureText(next.text ?? "", next.fontSize));
    dispatch({
      type: "change",
      key: `${next.id}:${key}`,
      update: withAnnotations(selection.pageId, (all) => all.map((item) => (item.id === next.id ? next : item))),
    });
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!selected || isTyping(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
    const distance = event.shiftKey ? 10 : 1;
    const nudge = {
      ArrowLeft: { x: selected.x - distance }, ArrowRight: { x: selected.x + distance },
      ArrowUp: { y: selected.y - distance }, ArrowDown: { y: selected.y + distance },
    }[event.key];
    if (nudge) changeSelected(nudge, "nudge");
    else if (event.key === "Delete" || event.key === "Backspace") act("delete");
    else if (event.key === "Escape") setSelection(null);
    else return;
    event.preventDefault();
  };

  return {
    pages, load, changePages,
    history: {
      canUndo: past.length > 0,
      canRedo: future.length > 0,
      undo: () => dispatch({ type: "undo" }),
      redo: () => dispatch({ type: "redo" }),
    },
    selected, select, add, replace, remove, act, changeSelected, onKeyDown,
    selectedOn: (page: string) => (selection?.pageId === page ? selection.id : null),
    clearSelection: () => setSelection(null),
  };
}
