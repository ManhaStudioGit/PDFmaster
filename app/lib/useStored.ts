import { useMemo, useSyncExternalStore } from "react";

/** Small things that this browser remembers. Other open tabs hear about changes too. */
const CHANGED = "manhatools-stored";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGED, onChange);
  };
}

function readText(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    // Private windows can refuse storage.
    return null;
  }
}

function parse<T>(text: string | null | undefined, fallback: T): T {
  try {
    return text ? (JSON.parse(text) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const readStored = <T>(key: string, fallback: T) => parse(readText(key), fallback);

/** Null forgets the value. */
export function writeStored(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    return;
  }
  window.dispatchEvent(new Event(CHANGED));
}

/** The stored value. Undefined until the page runs in the browser. The fallback has to stay the same object. */
export function useStored<T>(key: string, fallback: T): T | undefined {
  const text = useSyncExternalStore<string | null | undefined>(subscribe, () => readText(key), () => undefined);
  return useMemo(() => (text === undefined ? undefined : parse(text, fallback)), [text, fallback]);
}
