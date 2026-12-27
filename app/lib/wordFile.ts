import { openPdf } from "./pdfjs";
import type { Report } from "./useSavedFile";

/** Items closer together than this, in points, are on the same line. */
const SAME_LINE = 5;

/** Copies the text of a PDF into a Word document. `file` is null when there is no text at all. */
export async function pdfToWord(source: File, report: Report) {
  const { Document, Packer, PageBreak, Paragraph, TextRun } = await import("docx");
  const pdf = await openPdf(source);
  try {
    const emptyPages: number[] = [];
    const paragraphs: InstanceType<typeof Paragraph>[] = [];
    for (let number = 1; number <= pdf.numPages; number++) {
      report(number, pdf.numPages);
      const { items } = await (await pdf.getPage(number)).getTextContent();
      const lines: { y: number; words: string[] }[] = [];
      for (const item of items) {
        if (!("str" in item)) continue;
        const y = item.transform[5];
        const line = lines.at(-1);
        if (line && Math.abs(y - line.y) < SAME_LINE) line.words.push(item.str);
        else lines.push({ y, words: [item.str] });
      }
      const texts = lines.map((line) => line.words.join(" ")).filter((text) => text.trim() !== "");
      if (texts.length === 0) emptyPages.push(number);
      texts.forEach((text) => paragraphs.push(new Paragraph({ children: [new TextRun(text)], spacing: { after: 120 } })));
      if (number < pdf.numPages) paragraphs.push(new Paragraph({ children: [new PageBreak()] }));
    }
    const file = emptyPages.length === pdf.numPages ? null : await Packer.toBlob(new Document({ sections: [{ children: paragraphs }] }));
    return { file, emptyPages };
  } finally {
    await pdf.loadingTask.destroy();
  }
}
