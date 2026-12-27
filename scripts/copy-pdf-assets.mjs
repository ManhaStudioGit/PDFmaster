// Copies the pdf.js fonts, character maps and image decoders, and the files that read text in
// pictures, into public/, so the app serves them itself. Runs before `dev` and `build`, which keeps them on the installed version.
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const modules = new URL("../node_modules/", import.meta.url);
const ocr = "tesseract.js-core/tesseract-core";

const FOLDERS = {
  pdfjs: ["cmaps", "iccs", "standard_fonts", "wasm"].map((name) => `pdfjs-dist/${name}`),
  ocr: [
    "tesseract.js/dist/worker.min.js", `${ocr}-lstm.wasm.js`, `${ocr}-simd-lstm.wasm.js`, `${ocr}-relaxedsimd-lstm.wasm.js`,
    "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz", "@tesseract.js-data/ben/4.0.0_best_int/ben.traineddata.gz",
  ],
};

for (const [folder, sources] of Object.entries(FOLDERS)) {
  const target = new URL(`../public/${folder}/`, import.meta.url);
  await rm(target, { recursive: true, force: true });
  await mkdir(target, { recursive: true });
  for (const source of sources) {
    await cp(fileURLToPath(new URL(source, modules)), fileURLToPath(new URL(source.split("/").at(-1), target)), { recursive: true });
  }
  await writeFile(new URL(".gitignore", target), "*\n");
}
