import { plain, tidySpans, type DocBlock, type Span } from "./blocks.ts";

/** Reads bold, italic, code and links. */
export function readSpans(text: string, look: Omit<Span, "text"> = {}): Span[] {
  const spans: Span[] = [];
  const pattern = /\\([\\`*_[\]<>#+\-.!|])|`([^`]+)`|!\[([^\]]*)\]\([^)\s]+\)|\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)|(\*\*|__)(?=\S)([\s\S]*?\S)\6|(\*|_)(?=\S)([\s\S]*?\S)\8/g;
  let from = 0;
  for (const match of text.matchAll(pattern)) {
    // An underscore inside a word is only a letter.
    if ((match[6] === "__" || match[8] === "_") && /\w/.test(text[match.index - 1] ?? "")) continue;
    if (match.index < from) continue;
    spans.push({ ...look, text: text.slice(from, match.index) });
    from = match.index + match[0].length;
    if (match[1]) spans.push({ ...look, text: match[1] });
    else if (match[2]) spans.push({ ...look, code: true, text: match[2] });
    else if (match[4]) spans.push(...readSpans(match[4], { ...look, link: match[5] }));
    else if (match[7]) spans.push(...readSpans(match[7], { ...look, bold: true }));
    else if (match[9]) spans.push(...readSpans(match[9], { ...look, italic: true }));
    else if (match[3]) spans.push({ ...look, text: match[3] });
  }
  spans.push({ ...look, text: text.slice(from) });
  return tidySpans(spans);
}

const ITEM = /^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/;
const splitRow = (line: string) => line.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((cell) => cell.trim());

/** Reads the usual parts of Markdown: headings, paragraphs, lists, tables and code. */
export function readMarkdown(text: string): DocBlock[] {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const blocks: DocBlock[] = [];
  let paragraph: string[] = [];
  const finish = () => {
    if (paragraph.length) blocks.push({ kind: "paragraph", spans: readSpans(paragraph.map((line) => line.replace(/ {2,}$/, "\n")).join(" ").replace(/\n /g, "\n")) });
    paragraph = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const heading = /^ {0,3}(#{1,6})\s+(.*?)\s*#*$/.exec(line);
    const item = ITEM.exec(line);
    const fence = /^\s*(```|~~~)/.exec(line);
    if (fence) {
      finish();
      const end = lines.findIndex((other, index) => index > i && other.trim().startsWith(fence[1]));
      const last = end < 0 ? lines.length : end;
      blocks.push({ kind: "code", text: lines.slice(i + 1, last).join("\n") });
      i = last;
    } else if (heading) {
      finish();
      blocks.push({ kind: "heading", level: heading[1].length, spans: readSpans(heading[2]) });
    } else if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      finish();
    } else if (item) {
      finish();
      const level = Math.min(5, Math.floor(item[1].replace(/\t/g, "    ").length / 2));
      const last = blocks.at(-1);
      // A list can only go in one step at a time, however far it is moved in.
      const deepest = last?.kind === "item" ? last.level + 1 : 0;
      blocks.push({ kind: "item", ordered: /\d/.test(item[2]), level: Math.min(level, deepest), spans: readSpans(item[3]) });
    } else if (line.includes("|") && /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(lines[i + 1] ?? "")) {
      finish();
      const rows = [splitRow(line)];
      for (i += 2; i < lines.length && lines[i].includes("|"); i++) rows.push(splitRow(lines[i]));
      i--;
      blocks.push({ kind: "table", rows: rows.map((row) => row.map((cell): DocBlock[] => [{ kind: "paragraph", spans: readSpans(cell) }])) });
    } else if (line.trim() === "") finish();
    else if (paragraph.length === 0 && blocks.at(-1)?.kind === "item" && /^\s{2,}\S/.test(line)) {
      const last = blocks.at(-1) as Extract<DocBlock, { kind: "item" }>;
      last.spans = tidySpans([...last.spans, { text: " " }, ...readSpans(line.trim())]);
    } else paragraph.push(line.replace(/^\s*>\s?/, "").trimStart());
  }
  finish();
  return blocks;
}

/** Plain text: an empty line starts a new paragraph, and other line ends are kept. */
export function readPlainText(text: string): DocBlock[] {
  return text.replace(/\r\n?/g, "\n").split(/\n\s*\n/).map((part) => part.replace(/^\n+|\s+$/g, "")).filter(Boolean)
    .map((part) => ({ kind: "paragraph", spans: plain(part) }));
}
