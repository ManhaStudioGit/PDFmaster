import type { DocBlock, Span } from "./blocks.ts";
import { safeLink } from "./write.ts";

const PICTURE_TYPES: Record<string, "jpg" | "png" | "gif" | "bmp"> = { "image/jpeg": "jpg", "image/png": "png", "image/gif": "gif", "image/bmp": "bmp" };
/** Room for a picture on the page, in pixels. */
const WIDEST = 600;

/** Makes a .docx file. */
export async function writeWord(blocks: DocBlock[]): Promise<Blob> {
  const { AlignmentType, Document, ExternalHyperlink, HeadingLevel, ImageRun, LevelFormat, Packer, PageBreak, Paragraph, Table, TableCell, TableRow, TextRun, WidthType } = await import("docx");
  const HEADINGS = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3, HeadingLevel.HEADING_4, HeadingLevel.HEADING_5, HeadingLevel.HEADING_6];
  const ALIGN = { center: AlignmentType.CENTER, right: AlignmentType.RIGHT, justify: AlignmentType.JUSTIFIED };
  let list = 0;

  const runs = (spans: Span[]) => spans.map(({ text, bold, italic, code, link }) => {
    const href = link && safeLink(link);
    const parts = text.split("\n").map((line, index) => new TextRun({
      text: line, bold, italics: italic, break: index > 0 ? 1 : undefined, font: code ? "Consolas" : undefined, style: href ? "Hyperlink" : undefined,
    }));
    return href ? [new ExternalHyperlink({ link: href, children: parts })] : parts;
  }).flat();

  const write = async (parts: DocBlock[]): Promise<(InstanceType<typeof Paragraph> | InstanceType<typeof Table>)[]> => {
    const made: (InstanceType<typeof Paragraph> | InstanceType<typeof Table>)[] = [];
    for (const [index, block] of parts.entries()) {
      // Each list counts from 1 again.
      if (block.kind === "item" && parts[index - 1]?.kind !== "item") list++;
      if (block.kind === "heading") made.push(new Paragraph({ heading: HEADINGS[block.level - 1], children: runs(block.spans), spacing: { before: 240, after: 120 } }));
      if (block.kind === "paragraph") made.push(new Paragraph({ children: runs(block.spans), alignment: block.align && ALIGN[block.align], spacing: { after: 120 } }));
      if (block.kind === "item") {
        const level = Math.min(block.level, 5);
        made.push(new Paragraph({
          children: runs(block.spans), spacing: { after: 60 },
          ...(block.ordered ? { numbering: { reference: "numbers", level, instance: list } } : { bullet: { level } }),
        }));
      }
      if (block.kind === "code") made.push(...block.text.split("\n").map((text) => new Paragraph({ children: [new TextRun({ text, font: "Consolas", size: 19 })] })));
      if (block.kind === "pageBreak") made.push(new Paragraph({ children: [new PageBreak()] }));
      if (block.kind === "picture") {
        const picture = await (await fetch(block.url)).blob();
        const type = PICTURE_TYPES[picture.type];
        const scale = Math.min(1, WIDEST / block.width);
        if (type) {
          made.push(new Paragraph({
            children: [new ImageRun({ type, data: await picture.arrayBuffer(), transformation: { width: Math.round(block.width * scale), height: Math.round(block.height * scale) } })],
          }));
        }
      }
      if (block.kind === "table" && block.rows.length > 0) {
        const columns = Math.max(1, ...block.rows.map((row) => row.length));
        const rows = [];
        for (const row of block.rows) {
          const cells = [];
          // A shorter row stretches its last cell, so the table stays whole.
          for (const [column, cell] of (row.length ? row : [[]]).entries()) {
            const inside = await write(cell);
            const last = column === Math.max(0, row.length - 1);
            cells.push(new TableCell({ children: inside.length ? inside : [new Paragraph("")], columnSpan: last && columns - column > 1 ? columns - column : undefined }));
          }
          rows.push(new TableRow({ children: cells }));
        }
        made.push(new Table({ rows, width: { size: 100, type: WidthType.PERCENTAGE } }), new Paragraph(""));
      }
    }
    return made;
  };

  const children = await write(blocks);
  return Packer.toBlob(new Document({
    numbering: {
      config: [{
        reference: "numbers",
        levels: Array.from({ length: 6 }, (_, level) => ({
          level, format: LevelFormat.DECIMAL, text: `%${level + 1}.`, alignment: AlignmentType.START,
          style: { paragraph: { indent: { left: 720 * (level + 1), hanging: 360 } } },
        })),
      }],
    },
    sections: [{ children }],
  }));
}
