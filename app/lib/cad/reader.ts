import type { Drawing } from "./shapes.ts";

/** What `lib.rs` offers. */
type Native = {
  memory: WebAssembly.Memory;
  room: (size: number) => number;
  use_font: (start: number, size: number) => void;
  open_drawing: (start: number, size: number) => number;
  draw_sheet: (start: number, size: number) => number;
  result_start: () => number;
  result_size: () => number;
};

/** The file can't be read. The message is for the console, not for the person. */
export class DrawingError extends Error {}

/** Reads one drawing after another. Runs in a worker, and in the tests. */
export async function startReader(module: WebAssembly.Module, font: Uint8Array) {
  const { exports } = await WebAssembly.instantiate(module, {});
  const native = exports as unknown as Native;
  const give = (bytes: Uint8Array) => {
    const start = native.room(bytes.length);
    new Uint8Array(native.memory.buffer, start, bytes.length).set(bytes);
    return [start, bytes.length] as const;
  };
  const result = () => new Uint8Array(native.memory.buffer, native.result_start(), native.result_size()).slice();
  native.use_font(...give(font));
  return {
    open(bytes: Uint8Array): Drawing {
      const worked = native.open_drawing(...give(bytes)) === 1;
      const words = new TextDecoder().decode(result());
      if (!worked) throw new DrawingError(words);
      return JSON.parse(words);
    },
    /** The packed shapes of one sheet, or of the model when the name is empty. */
    draw(sheet: string) {
      native.draw_sheet(...give(new TextEncoder().encode(sheet)));
      return result();
    },
  };
}
