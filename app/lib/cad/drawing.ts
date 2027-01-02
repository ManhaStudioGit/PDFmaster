import { ReadableError } from "../pdfErrors.ts";
import { unpackShapes, type Drawing, type Shapes } from "./shapes.ts";
import type { Answer, Ask } from "./worker.ts";

const DAMAGED = "This drawing can't be read. It may be damaged or locked with a password. Open it in AutoCAD, save it again as a DWG or DXF file, then try that one.";
const NOT_LOADED = "The drawing tool didn't finish loading. Check your connection, then reload the page.";

type WithoutId<T> = T extends { id: number } ? Omit<T, "id"> : never;

/** What the first bytes say, because names can be wrong. */
function checkContent(bytes: Uint8Array) {
  const start = new TextDecoder("latin1").decode(bytes.subarray(0, 2048));
  if (/^AC(10|1\.|2\.)/.test(start)) return;
  if (start.startsWith("AutoCAD Binary DXF") || /^\uFEFF?(\xef\xbb\xbf)?\s*(999\s[^]*?\n)?\s*0\s*\r?\n\s*SECTION/i.test(start) || /\bSECTION\s*\r?\n\s*2\s*\r?\n/i.test(start)) return;
  throw new ReadableError("This file has no AutoCAD drawing in it, whatever its name says. Choose a DWG or DXF file.");
}

/** A drawing that is open in a worker, so the page stays quick. */
export type OpenDrawing = Drawing & {
  /** One sheet, or the model when the name is empty. */
  draw: (sheet: string) => Promise<Shapes>;
  close: () => void;
};

export async function openDrawing(file: File): Promise<OpenDrawing> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  checkContent(bytes);
  const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
  const waiting = new Map<number, { resolve: (value: unknown) => void; reject: (error: Error) => void }>();
  let last = 0;
  worker.addEventListener("message", ({ data }: MessageEvent<Answer>) => {
    const asked = waiting.get(data.id);
    waiting.delete(data.id);
    if ("value" in data) asked?.resolve(data.value);
    else asked?.reject(new ReadableError(data.damaged ? DAMAGED : NOT_LOADED, { cause: data.problem }));
  });
  worker.addEventListener("error", () => {
    waiting.forEach(({ reject }) => reject(new ReadableError(NOT_LOADED)));
    waiting.clear();
  });
  const ask = <T>(question: WithoutId<Ask>, give: Transferable[] = []) => new Promise<T>((resolve, reject) => {
    const id = ++last;
    waiting.set(id, { resolve: resolve as (value: unknown) => void, reject });
    worker.postMessage({ id, ...question }, give);
  });

  const drawn = new Map<string, Promise<Shapes>>();
  try {
    const drawing = await ask<Drawing>({ open: bytes }, [bytes.buffer]);
    return {
      ...drawing,
      draw: (sheet) => {
        const known = drawn.get(sheet);
        if (known) return known;
        const shapes = ask<Uint8Array>({ draw: sheet }).then(unpackShapes);
        drawn.set(sheet, shapes);
        return shapes;
      },
      close: () => worker.terminate(),
    };
  } catch (error) {
    worker.terminate();
    throw error;
  }
}
