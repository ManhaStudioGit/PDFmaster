import { useEffect } from "react";

export const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement
  && (target.isContentEditable || (target.matches("input, textarea, select") && !target.matches("[type=range], [type=checkbox]")));

/** Ctrl or Cmd with Z undoes. Adding Shift, or using Y, redoes. */
export function useUndoKeys({ undo, redo }: { undo: () => void; redo: () => void }, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || isTyping(event.target)) return;
      const key = event.key.toLowerCase();
      if (key !== "z" && key !== "y") return;
      event.preventDefault();
      if (key === "y" || event.shiftKey) redo();
      else undo();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [undo, redo, enabled]);
}
