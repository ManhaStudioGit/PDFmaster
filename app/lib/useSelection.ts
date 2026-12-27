import { useState } from "react";
import { idsBetween } from "./pageOrder";

/** Chosen items. Pressing one toggles it, and holding Shift adds everything from the last one. */
export function useSelection(ids: string[]) {
  const [chosen, setChosen] = useState<string[]>([]);
  const [last, setLast] = useState<string | null>(null);
  const known = new Set(ids);
  // Undo can take items away, so only those that still exist count.
  const selected = chosen.filter((id) => known.has(id));

  const toggle = (id: string, range: boolean) => {
    setLast(id);
    if (range && last) setChosen([...new Set([...selected, ...idsBetween(ids, last, id)])]);
    else setChosen(selected.includes(id) ? selected.filter((other) => other !== id) : [...selected, id]);
  };
  return { selected, toggle, select: setChosen };
}
