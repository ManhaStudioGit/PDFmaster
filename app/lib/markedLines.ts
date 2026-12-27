import type { Change } from "./diff.ts";

export type MarkedPart = { kind: "same" | "removed" | "added"; text: string; change?: number };

/** Both versions as one text: the newer one, with what is gone put back in its place. Each line is a paragraph. */
export function markedLines(before: string[][], after: string[][], changes: Change[]): MarkedPart[][] {
  const gone = before.flat();
  const lines: MarkedPart[][] = [];
  let index = 0;
  let next = 0;
  for (const words of after) {
    const line: MarkedPart[] = [];
    const add = (kind: MarkedPart["kind"], text: string, change?: number) => {
      const last = line.at(-1);
      if (last && last.kind === kind && last.change === change) last.text += ` ${text}`;
      else line.push({ kind, text, change });
    };
    for (const word of words) {
      while (next < changes.length && changes[next].added[1] <= index && changes[next].added[0] < index) next++;
      const change = changes[next];
      if (change && change.added[0] === index) {
        if (change.removed[1] > change.removed[0]) add("removed", gone.slice(...change.removed).join(" "), next);
        if (change.added[1] === index) next++;
      }
      const inside = changes[next] && index >= changes[next].added[0] && index < changes[next].added[1];
      add(inside ? "added" : "same", word, inside ? next : undefined);
      index++;
      if (inside && index === changes[next].added[1]) next++;
    }
    lines.push(line);
  }
  // What was taken off the end has no word of the newer version after it.
  for (; next < changes.length; next++) lines.push([{ kind: "removed", text: gone.slice(...changes[next].removed).join(" "), change: next }]);
  return lines;
}
