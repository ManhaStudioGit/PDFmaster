import { useCallback, useReducer } from "react";

const MAX_STEPS = 50;

type History<T> = { past: T[]; value: T; future: T[] };
type Action<T> =
  | { type: "change"; update: (value: T) => T }
  | { type: "reset"; value: T }
  | { type: "undo" }
  | { type: "redo" };

function reducer<T>(state: History<T>, action: Action<T>): History<T> {
  const { past, value, future } = state;
  switch (action.type) {
    case "change": {
      const next = action.update(value);
      return next === value ? state : { past: [...past, value].slice(-MAX_STEPS), value: next, future: [] };
    }
    case "reset":
      return { past: [], value: action.value, future: [] };
    case "undo":
      return past.length ? { past: past.slice(0, -1), value: past[past.length - 1], future: [value, ...future] } : state;
    case "redo":
      return future.length ? { past: [...past, value], value: future[0], future: future.slice(1) } : state;
  }
}

/** A value with undo and redo. Return the same value from an update to record nothing. */
export function useHistory<T>(initial: T) {
  const [state, dispatch] = useReducer(reducer<T>, { past: [], value: initial, future: [] });
  return {
    value: state.value,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    change: useCallback((update: (value: T) => T) => dispatch({ type: "change", update }), []),
    reset: useCallback((value: T) => dispatch({ type: "reset", value }), []),
    undo: useCallback(() => dispatch({ type: "undo" }), []),
    redo: useCallback(() => dispatch({ type: "redo" }), []),
  };
}
