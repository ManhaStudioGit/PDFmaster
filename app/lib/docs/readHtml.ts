import { tidySpans, type DocBlock, type Span } from "./blocks.ts";
import { safeLink } from "./write.ts";

const SKIPPED = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "HEAD", "svg", "IFRAME", "OBJECT", "BUTTON", "INPUT", "SELECT", "TEXTAREA"]);
const INLINE = new Set(["A", "ABBR", "B", "BDI", "BDO", "CITE", "CODE", "DEL", "DFN", "EM", "FONT", "I", "INS", "KBD", "LABEL", "MARK", "Q", "S", "SAMP", "SMALL", "SPAN", "STRONG", "SUB", "SUP", "TIME", "U", "VAR", "BR", "WBR"]);

/** Reads the text, headings, lists, tables and links of a web page. Nothing in it is run or loaded. */
export function readHtml(html: string): DocBlock[] {
  const { body } = new DOMParser().parseFromString(html, "text/html");

  const readChildren = (parent: Node, list: { ordered: boolean; level: number } | null): DocBlock[] => {
    const blocks: DocBlock[] = [];
    let spans: Span[] = [];
    let firstOfItem = list !== null;
    const finish = () => {
      const tidy = tidySpans(spans);
      if (tidy.length) tidy[0].text = tidy[0].text.trimStart();
      if (tidy.length) tidy[tidy.length - 1].text = tidy[tidy.length - 1].text.trimEnd();
      if (tidy.some((span) => span.text.trim())) {
        blocks.push(list && firstOfItem ? { kind: "item", ...list, spans: tidySpans(tidy) } : { kind: "paragraph", spans: tidySpans(tidy) });
        firstOfItem = false;
      }
      spans = [];
    };
    const readInline = (node: Node, look: Omit<Span, "text">) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = (node.textContent ?? "").replace(/\s+/g, " ");
        // Two spaces in a row count as one, also across tags.
        spans.push({ ...look, text: /(^|\s)$/.test(spans.at(-1)?.text ?? "") ? text.trimStart() : text });
        return;
      }
      if (!(node instanceof Element) || SKIPPED.has(node.tagName)) return;
      if (node.tagName === "BR") {
        spans.push({ ...look, text: "\n" });
        return;
      }
      if (!INLINE.has(node.tagName)) {
        readBlock(node);
        return;
      }
      const next = { ...look };
      if (["B", "STRONG"].includes(node.tagName)) next.bold = true;
      if (["I", "EM", "CITE"].includes(node.tagName)) next.italic = true;
      if (["CODE", "KBD", "SAMP"].includes(node.tagName)) next.code = true;
      if (node.tagName === "A") next.link = safeLink(node.getAttribute("href") ?? "") ?? look.link;
      node.childNodes.forEach((inner) => readInline(inner, next));
    };
    const readBlock = (element: Element) => {
      finish();
      const heading = /^H([1-6])$/.exec(element.tagName);
      if (heading) {
        const inner = readChildren(element, null).flatMap((block) => ("spans" in block ? block.spans : []));
        if (inner.length) blocks.push({ kind: "heading", level: Number(heading[1]), spans: inner.map((span) => ({ ...span, bold: undefined })) });
      } else if (element.tagName === "UL" || element.tagName === "OL") {
        const level = list ? list.level + 1 : 0;
        [...element.children].forEach((item) => blocks.push(...readChildren(item, { ordered: element.tagName === "OL", level })));
      } else if (element.tagName === "TABLE") {
        const rows = [...(element as HTMLTableElement).rows].map((row) => [...row.cells].map((cell) => readChildren(cell, null)));
        if (rows.length) blocks.push({ kind: "table", rows });
      } else if (element.tagName === "PRE") blocks.push({ kind: "code", text: (element.textContent ?? "").replace(/\n$/, "") });
      else if (element.tagName === "IMG") {
        const url = element.getAttribute("src") ?? "";
        // Pictures from the web are not loaded, because that would tell their owner about the visit.
        if (url.startsWith("data:image/")) {
          blocks.push({
            kind: "picture", url, name: element.getAttribute("alt") || "Picture",
            width: Number(element.getAttribute("width")) || 300, height: Number(element.getAttribute("height")) || 200,
          });
        }
      } else {
        const inner = readChildren(element, firstOfItem ? list : null);
        if (inner.length) firstOfItem = false;
        blocks.push(...inner);
      }
    };
    parent.childNodes.forEach((node) => readInline(node, {}));
    finish();
    return blocks;
  };
  return readChildren(body, null);
}
