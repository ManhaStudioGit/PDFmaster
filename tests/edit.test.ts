import assert from "node:assert/strict";
import { test } from "node:test";
import type { PDFDocument } from "pdf-lib";
import { saveEditedPdf, type Annotation, type EditedPage } from "../app/lib/pdf/edit.ts";
import { UnsupportedTextError } from "../app/lib/pdf/text.ts";
import { PNG, dataUrlSize, everythingIn, hex, linkTo, makePdf, near, readText, reload, textOf } from "./helpers.ts";

const annotation = (values: Partial<Annotation>): Annotation => ({
  id: "a", type: "text", x: 100, y: 200, width: 120, height: 24, rotation: 0,
  fontSize: 20, color: "#112233", fillColor: "transparent", strokeWidth: 0, ...values,
});
const page = (index: number, annotations: Annotation[] = [], documentId = "main"): EditedPage => ({
  width: 600, height: 800, source: { kind: "pdf", documentId, index }, annotations,
});
const save = (pages: EditedPage[], documents: Record<string, PDFDocument>) =>
  saveEditedPdf(pages, (id) => reload(documents[id]));

test("a deleted page is gone, even when another page links to it", async () => {
  const main = await makePdf();
  linkTo(main, 0, 1);
  const saved = await save([page(0), page(2)], { main });
  assert.deepEqual(textOf(await readText(saved)), ["Page 1 SECRET1", "Page 3 SECRET3"]);
  assert.ok(!(await everythingIn(saved)).includes(hex("SECRET2")));
});

test("moved pages keep their own notes", async () => {
  const saved = await save(
    [page(2, [annotation({ text: "on three" })]), page(0), page(1)], { main: await makePdf() });
  const pages = await readText(saved);
  assert.deepEqual(pages.map((items) => items[0].text), ["Page 3 SECRET3", "Page 1 SECRET1", "Page 2 SECRET2"]);
  const note = pages[0].find((item) => item.text === "on three")!;
  assert.ok(near(note.x, 100) && near(note.y, 200 + 20 * 0.93));
});

test("pages from another PDF and pictures as pages are saved in order", async () => {
  const picture: EditedPage = { width: 595, height: 842, source: { kind: "image", imageData: PNG }, annotations: [] };
  const saved = await save([page(0), picture, page(1, [], "extra")], {
    main: await makePdf(), extra: await makePdf({ pages: 2, size: [300, 300] }),
  });
  assert.deepEqual(textOf(await readText(saved)), ["Page 1 SECRET1", "", ""]);
  assert.ok((await everythingIn(saved)).includes(hex("SECRET2")));
});

test("every kind of annotation can be saved, turned, on a rotated page", async () => {
  const points = [{ x: 0, y: 0 }, { x: 0.5, y: 1 }, { x: 1, y: 0 }];
  const saved = await save([page(0, [
    annotation({ type: "rectangle", strokeWidth: 3, rotation: 0.4 }),
    annotation({ type: "circle", strokeWidth: 3, rotation: 0.4 }),
    annotation({ type: "circle", fillColor: "#ff0000" }),
    annotation({ type: "cover", fillColor: "#ffffff", color: "#ffffff" }),
    annotation({ type: "draw", points, strokeWidth: 2, rotation: 1 }),
    annotation({ type: "image", imageData: PNG, rotation: 1 }),
    annotation({ text: "two\nlines", height: 48, rotation: Math.PI / 6 }),
  ])], { main: await makePdf({ rotation: 90 }) });
  const [items] = await readText(saved);
  assert.equal(items.find((item) => item.text === "two")!.angle, 30);
  assert.equal(items.find((item) => item.text === "lines")!.angle, 30);
  assert.ok(!(await everythingIn(saved)).includes("NaN"));
});

test("text outside the built-in fonts is drawn as a picture", async () => {
  const pages = [page(0, [annotation({ text: "বাংলা" })])];
  const main = await makePdf();
  await assert.rejects(save(pages, { main }), UnsupportedTextError);
  let asked = "";
  const saved = await saveEditedPdf(pages, () => reload(main), async (text) => {
    asked = text;
    return dataUrlSize(PNG);
  });
  assert.equal(asked, "বাংলা");
  assert.ok((await everythingIn(saved)).includes("/Image"));
});
