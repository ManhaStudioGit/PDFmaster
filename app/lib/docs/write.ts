import { itemNumbers, linesOf, textOf, type DocBlock, type Span } from "./blocks.ts";

const escapeHtml = (text: string) => text.replace(/[&<>"]/g, (letter) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[letter]!);

/** Only addresses that lead to a page or a mailbox, so a document can't carry a script. */
export const safeLink = (link: string) => (/^(https?:|mailto:|#)/i.test(link.trim()) ? link.trim() : undefined);

function spansToHtml(spans: Span[]) {
  return spans.map(({ text, bold, italic, code, link }) => {
    let html = escapeHtml(text).replace(/\n/g, "<br>");
    if (code) html = `<code>${html}</code>`;
    if (italic) html = `<em>${html}</em>`;
    if (bold) html = `<strong>${html}</strong>`;
    const href = link && safeLink(link);
    return href ? `<a href="${escapeHtml(href)}">${html}</a>` : html;
  }).join("");
}

export function toHtml(blocks: DocBlock[]): string {
  const parts: string[] = [];
  /** Lists that are still open, from the outside in. */
  const open: string[] = [];
  const closeTo = (depth: number) => { while (open.length > depth) parts.push(`</li></${open.pop()}>`); };
  for (const block of blocks) {
    if (block.kind === "item") {
      const tag = block.ordered ? "ol" : "ul";
      closeTo(block.level + 1);
      if (open.length === block.level + 1 && open[block.level] !== tag) closeTo(block.level);
      if (open.length === block.level + 1) parts.push("</li><li>");
      while (open.length <= block.level) {
        parts.push(`<${tag}><li>`);
        open.push(tag);
      }
      parts.push(spansToHtml(block.spans));
      continue;
    }
    closeTo(0);
    if (block.kind === "heading") parts.push(`<h${block.level}>${spansToHtml(block.spans)}</h${block.level}>`);
    if (block.kind === "paragraph") parts.push(`<p${block.align ? ` style="text-align:${block.align}"` : ""}>${spansToHtml(block.spans) || "<br>"}</p>`);
    if (block.kind === "code") parts.push(`<pre><code>${escapeHtml(block.text)}</code></pre>`);
    if (block.kind === "pageBreak") parts.push(`<div style="break-after:page"></div>`);
    if (block.kind === "picture") parts.push(`<p><img src="${escapeHtml(block.url)}" alt="${escapeHtml(block.name)}" width="${Math.round(block.width)}" height="${Math.round(block.height)}"></p>`);
    if (block.kind === "table") parts.push(`<table>${block.rows.map((row) => `<tr>${row.map((cell) => `<td>${toHtml(cell)}</td>`).join("")}</tr>`).join("")}</table>`);
  }
  closeTo(0);
  return parts.join("\n");
}

const PAGE_STYLE = `
body{font:11pt/1.5 Calibri,Carlito,"Noto Sans Bengali",Arial,sans-serif;color:#111;margin:0;overflow-wrap:anywhere}
h1{font-size:20pt}h2{font-size:15pt}h3{font-size:12.5pt}h1,h2,h3,h4,h5,h6{line-height:1.25;margin:1.1em 0 .4em;break-after:avoid}
p{margin:0 0 .6em}ul,ol{margin:0 0 .6em;padding-left:2em}img{max-width:100%;height:auto}
table{border-collapse:collapse;width:100%;margin:0 0 1em}td,th{border:1px solid #999;padding:4px 7px;vertical-align:top;text-align:left}td p{margin:0}
tr{break-inside:avoid}pre{white-space:pre-wrap;background:#f3f3f3;padding:8px;font-size:9.5pt}`;

/** A whole web page that looks good on paper too. */
export const toWebPage = (blocks: DocBlock[], title: string) =>
  `<!doctype html>\n<html>\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width">\n<title>${escapeHtml(title)}</title>\n<style>${PAGE_STYLE}</style>\n</head>\n<body>\n${toHtml(blocks)}\n</body>\n</html>\n`;

/** Signs that would change how the text looks. */
const escapeMarkdown = (text: string) => text.replace(/([\\`*_[\]<>])/g, "\\$1").replace(/^(\s*)([#+-]|\d+[.)])(?=\s)/, "$1\\$2");

function spansToMarkdown(spans: Span[]) {
  return spans.map(({ text, bold, italic, code, link }) => {
    if (code) return `\`${text}\``;
    // The marks must touch the words, so spaces stay outside.
    const [, before, words, after] = /^(\s*)([\s\S]*?)(\s*)$/.exec(text)!;
    if (!words) return text;
    const mark = `${bold ? "**" : ""}${italic ? "*" : ""}`;
    const marked = `${mark}${escapeMarkdown(words)}${[...mark].reverse().join("")}`;
    const href = link && safeLink(link);
    return `${before}${href ? `[${marked}](${href})` : marked}${after}`;
  }).join("").replace(/\n/g, "  \n");
}

export function toMarkdown(blocks: DocBlock[], { pictures = false } = {}): string {
  const numbers = itemNumbers(blocks);
  let out = "";
  blocks.forEach((block, index) => {
    const before = blocks[index - 1];
    const follows = block.kind === "item" && before?.kind === "item" && (block.level > 0 || before.level > 0 || block.ordered === before.ordered);
    let text = "";
    if (block.kind === "heading") text = `${"#".repeat(block.level)} ${spansToMarkdown(block.spans)}`;
    if (block.kind === "paragraph") text = spansToMarkdown(block.spans);
    if (block.kind === "item") text = `${"   ".repeat(block.level)}${block.ordered ? `${numbers[index]}.` : "-"} ${spansToMarkdown(block.spans)}`;
    if (block.kind === "code") text = `\`\`\`\n${block.text}\n\`\`\``;
    if (block.kind === "picture") text = pictures ? `![${block.name.replace(/[[\]]/g, "")}](${block.url})` : "";
    if (block.kind === "table" && block.rows.length > 0) {
      const width = Math.max(...block.rows.map((row) => row.length));
      const line = (cells: string[]) => `| ${Array.from({ length: width }, (_, column) => cells[column] ?? "").join(" | ")} |`;
      const rows = block.rows.map((row) => line(row.map((cell) => linesOf(cell).join(" ").replace(/\|/g, "\\|"))));
      text = [rows[0], line(Array(width).fill("---")), ...rows.slice(1)].join("\n");
    }
    if (!text.trim()) return;
    out += `${out ? (follows ? "\n" : "\n\n") : ""}${text}`;
  });
  return out ? `${out}\n` : "";
}

export function toText(blocks: DocBlock[]): string {
  const numbers = itemNumbers(blocks);
  const parts = blocks.flatMap((block, index) => {
    if (block.kind === "item") return [`${"   ".repeat(block.level)}${block.ordered ? `${numbers[index]}.` : "-"} ${textOf(block.spans)}`];
    if (block.kind === "table" || block.kind === "code") return [linesOf([block]).join("\n")];
    return "spans" in block && textOf(block.spans).trim() ? [textOf(block.spans)] : [];
  });
  return parts.length ? `${parts.join("\n\n")}\n` : "";
}
