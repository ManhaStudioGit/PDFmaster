import { tidySpans, type DocBlock, type Span } from "./blocks.ts";
import { EMU_PER_PIXEL, all, attr, child, first, openOfficeFile } from "./officeFile";

type Style = { heading?: number; numId?: string; level?: number; bold?: boolean; italic?: boolean };
type Picture = Extract<DocBlock, { kind: "picture" }>;

/** "w:b" switches bold on, unless it says "0". */
const isOn = (parent: Element | null, name: string) => {
  const element = child(parent, name);
  return element ? !["0", "false", "none"].includes(attr(element, "val") ?? "") : undefined;
};

/** Reads the text, headings, lists, tables, links and pictures of a .docx file. */
export async function readWord(file: File): Promise<DocBlock[]> {
  const office = await openOfficeFile(file);
  const body = first(await office.xml("word/document.xml"), "body");
  if (!body) throw new Error("This is not a Word file.");
  const links = await office.links("word/document.xml");

  const styleElements = new Map(all(await office.xml("word/styles.xml"), "style").map((style) => [attr(style, "styleId")!, style]));
  const styles = new Map<string, Style>();
  const styleOf = (id: string | null): Style => {
    const element = id ? styleElements.get(id) : undefined;
    if (!id || !element) return {};
    const known = styles.get(id);
    if (known) return known;
    // Set first, in case a damaged file has styles that build on each other in a circle.
    styles.set(id, {});
    const base = styleOf(attr(child(element, "basedOn"), "val"));
    const paragraph = child(element, "pPr");
    const run = child(element, "rPr");
    const name = attr(child(element, "name"), "val") ?? "";
    const named = /^heading (\d)$/i.exec(name)?.[1] ?? (/^title$/i.test(name) ? "1" : undefined);
    const outline = attr(child(paragraph, "outlineLvl"), "val");
    const heading = named ? Number(named) : outline ? Number(outline) + 1 : base.heading;
    const numbering = child(paragraph, "numPr");
    const style: Style = {
      heading: heading && heading <= 6 ? heading : undefined,
      numId: attr(child(numbering, "numId"), "val") ?? base.numId,
      level: Number(attr(child(numbering, "ilvl"), "val") ?? base.level ?? 0),
      bold: isOn(run, "b") ?? base.bold, italic: isOn(run, "i") ?? base.italic,
    };
    styles.set(id, style);
    return style;
  };

  const numbering = await office.xml("word/numbering.xml");
  const lists = new Map(all(numbering, "abstractNum").map((list) => [attr(list, "abstractNumId"), list]));
  const listOf = new Map(all(numbering, "num").map((num) => [attr(num, "numId"), lists.get(attr(child(num, "abstractNumId"), "val"))]));
  const isOrdered = (numId: string, level: number) => {
    const found = [...(listOf.get(numId)?.children ?? [])].find((element) => element.localName === "lvl" && attr(element, "ilvl") === `${level}`);
    return !["bullet", "none", null].includes(attr(child(found, "numFmt"), "val"));
  };

  /** The text and pictures in a paragraph, a link or a run. */
  const readInside = async (parent: Element, look: Omit<Span, "text">, spans: Span[], extras: (Picture | "pageBreak")[]) => {
    for (const element of parent.children) {
      switch (element.localName) {
        case "r": {
          const properties = child(element, "rPr");
          const style = styleOf(attr(child(properties, "rStyle"), "val"));
          if (isOn(properties, "vanish")) break;
          await readInside(element, {
            ...look,
            bold: (isOn(properties, "b") ?? style.bold ?? look.bold) || undefined,
            italic: (isOn(properties, "i") ?? style.italic ?? look.italic) || undefined,
          }, spans, extras);
          break;
        }
        case "t": spans.push({ ...look, text: element.textContent ?? "" }); break;
        case "tab": spans.push({ ...look, text: "\t" }); break;
        case "noBreakHyphen": spans.push({ ...look, text: "-" }); break;
        case "br":
          if (attr(element, "type") === "page") extras.push("pageBreak");
          else spans.push({ ...look, text: "\n" });
          break;
        case "hyperlink": {
          const target = links.get(attr(element, "id") ?? "")?.target;
          await readInside(element, { ...look, link: target }, spans, extras);
          break;
        }
        case "drawing": {
          const path = links.get(attr(first(element, "blip"), "embed") ?? "")?.target;
          const url = path && await office.picture(path);
          const size = first(element, "extent");
          if (!url) break;
          extras.push({
            kind: "picture", url, name: attr(first(element, "docPr"), "descr") ?? "Picture",
            width: Number(attr(size, "cx") ?? 0) / EMU_PER_PIXEL || 300, height: Number(attr(size, "cy") ?? 0) / EMU_PER_PIXEL || 200,
          });
          break;
        }
        // The same picture is often there twice, for older and newer programs.
        case "AlternateContent": await readInside(child(element, "Choice") ?? element, look, spans, extras); break;
        case "ins": case "smartTag": case "sdt": case "sdtContent": case "fldSimple": await readInside(element, look, spans, extras); break;
      }
    }
  };

  const readParagraph = async (paragraph: Element): Promise<DocBlock[]> => {
    const properties = child(paragraph, "pPr");
    const style = styleOf(attr(child(properties, "pStyle"), "val"));
    const own = child(properties, "numPr");
    const numId = attr(child(own, "numId"), "val") ?? style.numId;
    const level = Number(attr(child(own, "ilvl"), "val") ?? style.level ?? 0);
    const align = ({ center: "center", right: "right", end: "right", both: "justify" } as const)[attr(child(properties, "jc"), "val") ?? ""];
    const found: Span[] = [];
    const extras: (Picture | "pageBreak")[] = [];
    // A heading is bold by itself.
    await readInside(paragraph, style.heading ? {} : { bold: style.bold || undefined, italic: style.italic || undefined }, found, extras);
    const spans = tidySpans(style.heading ? found.map((span) => ({ ...span, bold: undefined })) : found);
    const blocks: DocBlock[] = [];
    if (isOn(properties, "pageBreakBefore")) blocks.push({ kind: "pageBreak" });
    if (spans.some((span) => span.text.trim())) {
      if (style.heading) blocks.push({ kind: "heading", level: style.heading, spans });
      else if (numId && numId !== "0") blocks.push({ kind: "item", ordered: isOrdered(numId, level), level: Math.min(level, 8), spans });
      else blocks.push({ kind: "paragraph", spans, align });
    }
    blocks.push(...extras.map((extra): DocBlock => (extra === "pageBreak" ? { kind: "pageBreak" } : extra)));
    return blocks;
  };

  const readBody = async (parent: Element): Promise<DocBlock[]> => {
    const blocks: DocBlock[] = [];
    for (const element of parent.children) {
      if (element.localName === "p") blocks.push(...await readParagraph(element));
      else if (element.localName === "tbl") {
        const rows: DocBlock[][][] = [];
        for (const row of [...element.children].filter((item) => item.localName === "tr")) {
          const cells: DocBlock[][] = [];
          for (const cell of [...row.children].filter((item) => item.localName === "tc")) cells.push(await readBody(cell));
          rows.push(cells);
        }
        blocks.push({ kind: "table", rows });
      } else if (["sdt", "sdtContent", "ins"].includes(element.localName)) blocks.push(...await readBody(element));
    }
    return blocks;
  };
  return readBody(body);
}
