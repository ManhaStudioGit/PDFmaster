import type { Worker } from "tesseract.js";
import type { FoundWord } from "./pdf/hiddenText.ts";

export type OcrLanguage = "eng" | "ben" | "eng+ben";
/** Lines of words, grouped in paragraphs. Places are in pixels of the picture. */
export type OcrText = { lines: FoundWord[][] }[];

/** Words the reader is less sure about than this are mostly dirt and lines. */
const SURE = 25;
/** How wide and high a page should be drawn for reading, in pixels. More takes longer and finds no more. */
export const READING_SIZE = 3000;

/** Starts reading text in pictures. It runs in this browser, with files from this website. Call `stop` at the end. */
export async function startReading(language: OcrLanguage) {
  const { createWorker, OEM } = await import("tesseract.js");
  const worker: Worker = await createWorker(language.split("+"), OEM.LSTM_ONLY, {
    // The script needs whole addresses, because it runs apart from the page.
    workerPath: new URL("/ocr/worker.min.js", location.href).href,
    corePath: new URL("/ocr", location.href).href,
    langPath: new URL("/ocr", location.href).href,
    workerBlobURL: false,
  });
  return {
    stop: () => void worker.terminate(),
    async read(picture: HTMLCanvasElement): Promise<OcrText> {
      const { data } = await worker.recognize(picture, {}, { blocks: true });
      return (data.blocks ?? []).flatMap((block) => block.paragraphs).flatMap(({ lines }) => {
        const read = lines.map(({ words, baseline }) => {
          const slope = (baseline.y1 - baseline.y0) / Math.max(1, baseline.x1 - baseline.x0);
          return words.filter((word) => word.confidence >= SURE && word.text.trim()).map(({ text, bbox }): FoundWord => ({
            text: text.trim(), box: { x: bbox.x0, y: bbox.y0, width: bbox.x1 - bbox.x0, height: bbox.y1 - bbox.y0 },
            baseline: baseline.y0 + (bbox.x0 - baseline.x0) * slope,
          }));
        }).filter((line) => line.length > 0);
        return read.length ? [{ lines: read }] : [];
      });
    },
  };
}

export type Reader = Awaited<ReturnType<typeof startReading>>;

export const textOfLine = (line: FoundWord[]) => line.map((word) => word.text).join(" ");

/** The words of a paragraph as one line. A word that was split at the end of a line is joined again. */
export const paragraphText = (lines: string[]) => lines.join("\n").replace(/(\p{Ll})-\n(?=\p{Ll})/gu, "$1").replace(/\n/g, " ");
