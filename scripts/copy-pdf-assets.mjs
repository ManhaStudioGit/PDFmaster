// Copies the pdf.js fonts, character maps and image decoders into public/, so the app serves
// them itself. Runs before `dev` and `build`, which keeps them on the installed version.
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const source = new URL("../node_modules/pdfjs-dist/", import.meta.url);
const target = new URL("../public/pdfjs/", import.meta.url);

await rm(target, { recursive: true, force: true });
await mkdir(target, { recursive: true });
for (const folder of ["cmaps", "iccs", "standard_fonts", "wasm"]) {
  await cp(fileURLToPath(new URL(folder, source)), fileURLToPath(new URL(folder, target)), { recursive: true });
}
await writeFile(new URL(".gitignore", target), "*\n");
