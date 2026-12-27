/** Letters that look the same. */
export type Span = { text: string; bold?: boolean; italic?: boolean; code?: boolean; link?: string };

/** One part of a document, whatever program made it. Every reader gives these, and every writer takes them. */
export type DocBlock =
  | { kind: "heading"; level: number; spans: Span[] }
  | { kind: "paragraph"; spans: Span[]; align?: "center" | "right" | "justify" }
  | { kind: "item"; ordered: boolean; level: number; spans: Span[] }
  /** Rows of cells. Each cell has its own parts. */
  | { kind: "table"; rows: DocBlock[][][] }
  /** `url` holds the picture itself. The size is in pixels, 96 for each inch. */
  | { kind: "picture"; url: string; width: number; height: number; name: string }
  | { kind: "code"; text: string }
  | { kind: "pageBreak" };

export const plain = (text: string): Span[] => [{ text }];
export const textOf = (spans: Span[]) => spans.map((span) => span.text).join("");

/** Joins neighbors that look the same, and drops empty ones. */
export function tidySpans(spans: Span[]) {
  const tidy: Span[] = [];
  for (const span of spans) {
    const last = tidy.at(-1);
    if (!span.text) continue;
    if (last && last.bold === span.bold && last.italic === span.italic && last.code === span.code && last.link === span.link) last.text += span.text;
    else tidy.push({ ...span });
  }
  return tidy;
}

/** The number of each item in its list. Anything else than an item, or another kind of list, starts again at 1. */
export function itemNumbers(blocks: DocBlock[]) {
  const counters: number[] = [];
  const kinds: boolean[] = [];
  return blocks.map((block) => {
    if (block.kind !== "item") {
      counters.length = 0;
      return 0;
    }
    counters.length = Math.min(counters.length, block.level + 1);
    if (kinds[block.level] !== block.ordered) counters[block.level] = 0;
    kinds[block.level] = block.ordered;
    counters[block.level] = (counters[block.level] ?? 0) + 1;
    return counters[block.level];
  });
}

/** The words of each paragraph, for comparing and counting. */
export function linesOf(blocks: DocBlock[]): string[] {
  return blocks.flatMap((block) => {
    if (block.kind === "table") return block.rows.map((row) => row.map((cell) => linesOf(cell).join(" ")).join("\t"));
    if (block.kind === "code") return block.text.split("\n");
    return "spans" in block ? [textOf(block.spans)] : [];
  }).filter((line) => line.trim() !== "");
}
