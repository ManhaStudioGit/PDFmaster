import assert from "node:assert/strict";
import { test } from "node:test";
import { arrangeText, joinAreas, usualSize, type Piece } from "../app/lib/pdf/words.ts";

const line = (text: string, y: number, { size = 10, x = 50, width = 400 } = {}): Piece => ({ text, x, y, width, size });
const all = { structure: true, pageNumbers: false };
const page = [
  line("Our plan", 80, { size: 24, width: 120 }),
  line("The ground floor becomes one shared", 120),
  line("studio with twelve desks.", 133, { width: 200 }),
  line("Scope", 170, { size: 13, width: 40 }),
  line("• New floor", 190, { width: 80 }),
  line("• New lights", 203, { width: 90 }),
  line("1. First step", 230, { width: 90 }),
  line("Page 3 of 8", 810, { width: 60 }),
];

test("headings, paragraphs and lists are found", () => {
  const blocks = arrangeText(page, 842, usualSize([page]), all);
  assert.deepEqual(blocks.map(({ style, text }) => [style, text]), [
    ["title", "Our plan"], ["plain", "The ground floor becomes one shared studio with twelve desks."], ["heading", "Scope"],
    ["bullet", "New floor"], ["bullet", "New lights"], ["plain", "1. First step"],
  ]);
});

test("without structure every line stays on its own", () => {
  const blocks = arrangeText(page, 842, 10, { structure: false, pageNumbers: true });
  assert.equal(blocks.length, page.length);
  assert.equal(blocks.at(-1)?.text, "Page 3 of 8");
  assert.ok(blocks.every((block) => block.style === "plain"));
});

test("only a number near the edge counts as a page number", () => {
  const blocks = arrangeText([line("12", 400), line("12", 820)], 842, 10, all);
  assert.deepEqual(blocks.map((block) => block.y), [400]);
});

test("pieces on one line get a space only where there is a gap", () => {
  const blocks = arrangeText([line("Mill", 50, { width: 20 }), line("Lane", 51, { x: 70, width: 20 }), line("house", 50, { x: 100, width: 30 })], 842, 10, all);
  assert.deepEqual(blocks.map((block) => block.text), ["MillLane house"]);
});

test("strips of one photo become one area", () => {
  const strip = (top: number) => ({ left: 10, right: 200, top, bottom: top + 20 });
  assert.deepEqual(joinAreas([strip(0), strip(40), strip(20), { left: 300, right: 400, top: 0, bottom: 50 }]), [
    { left: 10, right: 200, top: 0, bottom: 60 }, { left: 300, right: 400, top: 0, bottom: 50 },
  ]);
});
