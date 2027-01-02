import { startReader } from "./reader.ts";

export type Ask = { id: number } & ({ open: Uint8Array } | { draw: string });
export type Answer = { id: number } & ({ value: unknown } | { problem: string; damaged: boolean });

const load = async (url: URL) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url.pathname} gave ${response.status}`);
  return response.arrayBuffer();
};
const reader = (async () => {
  const [code, font] = await Promise.all([load(new URL("./reader.wasm", import.meta.url)), load(new URL("./LiberationSans-Regular.ttf", import.meta.url))]);
  return startReader(await WebAssembly.compile(code), new Uint8Array(font));
})();
// The first question reports a problem with loading.
reader.catch(() => {});

const answer = (message: Answer, give: Transferable[] = []) => (self as unknown as Worker).postMessage(message, give);

self.addEventListener("message", async ({ data: ask }: MessageEvent<Ask>) => {
  let loaded = false;
  try {
    const { open, draw } = await reader;
    loaded = true;
    if ("open" in ask) return answer({ id: ask.id, value: open(ask.open) });
    const shapes = draw(ask.draw);
    answer({ id: ask.id, value: shapes }, [shapes.buffer]);
  } catch (error) {
    answer({ id: ask.id, problem: `${error}`, damaged: loaded });
  }
});
