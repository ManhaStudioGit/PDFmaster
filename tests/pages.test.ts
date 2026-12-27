import assert from "node:assert/strict";
import { test } from "node:test";
import { PDFDocument, PDFName, degrees } from "pdf-lib";
import { extractPages, mergePdfs, rotatePages } from "../app/lib/pdf/pages.ts";
import { PNG, everythingIn, hex, linkTo, makePdf, readText, reload, textOf } from "./helpers.ts";

test("split keeps the chosen pages in the chosen order", async () => {
  const saved = await extractPages(await reload(await makePdf()), [2, 0]);
  assert.deepEqual(textOf(await readText(saved)), ["Page 3 SECRET3", "Page 1 SECRET1"]);
});

test("a removed page is not hidden in the file when another page links to it", async () => {
  const doc = await makePdf();
  linkTo(doc, 0, 1);
  const contents = await everythingIn(await extractPages(await reload(doc), [0, 2]));
  assert.ok(contents.includes(hex("SECRET1")));
  assert.ok(!contents.includes(hex("SECRET2")));
});

test("form values from a removed page are not kept", async () => {
  const doc = await makePdf();
  const field = doc.getForm().createTextField("name");
  field.setText("KEEPOUT");
  field.addToPage(doc.getPage(1));
  linkTo(doc, 0, 1);
  const contents = await everythingIn(await extractPages(await reload(doc), [0]));
  assert.ok(!contents.includes("KEEPOUT") && !contents.includes(hex("KEEPOUT")));
});

test("a picture that is only on a removed page is not kept", async () => {
  const doc = await makePdf({ pages: 2 });
  const image = await doc.embedPng(PNG);
  doc.getPage(0).drawImage(image);
  doc.getPage(1).drawImage(await doc.embedPng(PNG));
  await doc.flush();
  // Give both pages one shared resource list, as many PDF programs do.
  const [first, second] = doc.getPages();
  const shared = first.node.Resources()!;
  const pictures = shared.lookup(PDFName.of("XObject"));
  const others = second.node.Resources()!.lookup(PDFName.of("XObject"));
  // @ts-expect-error entries() exists on the dictionaries used here
  for (const [name, value] of others.entries()) pictures.set(name, value);
  second.node.set(PDFName.of("Resources"), shared);

  const saved = await PDFDocument.load(await extractPages(await reload(doc), [0]));
  const images = saved.context.enumerateIndirectObjects()
    .filter(([, object]) => object.toString().includes("/Subtype /Image"));
  assert.equal(images.length, 1);
});

test("merge keeps every page in order", async () => {
  const files = [await makePdf({ pages: 2 }), await makePdf({ pages: 1 })];
  const saved = await mergePdfs(files.map((file) => () => reload(file)));
  assert.deepEqual(textOf(await readText(saved)), ["Page 1 SECRET1", "Page 2 SECRET2", "Page 1 SECRET1"]);
});

test("rotate adds to the rotation a page already has", async () => {
  const doc = await makePdf({ pages: 4, rotation: 90 });
  doc.getPage(3).setRotation(degrees(-90));
  const saved = await PDFDocument.load(await rotatePages(await reload(doc), [90, 270, 0, 90]));
  assert.deepEqual(saved.getPages().map((page) => page.getRotation().angle), [180, 0, 90, 0]);
});
