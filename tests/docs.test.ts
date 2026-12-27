import assert from "node:assert/strict";
import { test } from "node:test";
import { diffLists, diffWords } from "../app/lib/diff.ts";
import { readMarkdown, readPlainText } from "../app/lib/docs/readMarkdown.ts";
import { markedLines } from "../app/lib/markedLines.ts";
import { wordsOnPage } from "../app/lib/pdf/pageWords.ts";
import { toHtml, toMarkdown, toText } from "../app/lib/docs/write.ts";

const words = (text: string) => text.split("\n").map((line) => line.split(" "));

test("the difference between two lists is where one item changed", () => {
  assert.deepEqual(diffLists([..."abcd"], [..."abxd"]), [{ removed: [2, 3], added: [2, 3] }]);
  assert.deepEqual(diffLists([..."abc"], [..."abc"]), []);
  assert.deepEqual(diffLists([], ["a"]), [{ removed: [0, 0], added: [0, 1] }]);
});

test("putting the changes into the first list always gives the second", () => {
  let seed = 7;
  const random = (max: number) => (seed = (seed * 16807) % 2147483647) % max;
  for (let round = 0; round < 300; round++) {
    const a = Array.from({ length: random(30) }, () => "abcde"[random(5)]);
    const b = Array.from({ length: random(30) }, () => "abcde"[random(5)]);
    const rebuilt = [...a];
    diffLists(a, b).reverse().forEach(({ removed, added }) => rebuilt.splice(removed[0], removed[1] - removed[0], ...b.slice(...added)));
    assert.deepEqual(rebuilt, b);
  }
});

test("words that only moved to another line are no change", () => {
  assert.deepEqual(diffWords(words("one two three\nfour five"), words("one two\nthree four five")), []);
  assert.deepEqual(diffWords(words("pay 100 in May"), words("pay 120 in May")), [{ removed: [1, 2], added: [1, 2] }]);
});

const SAMPLE = `# Title

A **bold** word, *one* in italics, and a [link](https://example.com).

- first
   - inner
- second

1. one
2. two

| Name | Price |
| --- | --- |
| Lamp | 40 |

\`\`\`
code  here
\`\`\`
`;

test("Markdown stays the same after reading and writing", () => {
  assert.equal(toMarkdown(readMarkdown(SAMPLE)), SAMPLE);
});

test("signs in plain text do not turn into Markdown", () => {
  const text = "2 * 3 * 4 = 24 and snake_case_name\n";
  assert.equal(toText(readMarkdown(toMarkdown(readPlainText(text)))), text);
});

test("lists are nested in HTML, and scripts in links are dropped", () => {
  assert.equal(toHtml(readMarkdown("- a\n   - b\n- c")).replace(/\n/g, ""), "<ul><li>a<ul><li>b</li></ul></li><li>c</li></ul>");
  assert.equal(toHtml(readMarkdown("[x](javascript:alert) <b>")), "<p>x &lt;b&gt;</p>");
});

test("the marked text holds both versions", () => {
  const [before, after] = [words("one two three\nfour five six\nseven"), words("one 2 three new\nfour six")];
  const marked = markedLines(before, after, diffWords(before, after));
  const without = (kind: string) => marked.flat().filter((part) => part.kind !== kind).map((part) => part.text).join(" ");
  assert.equal(without("removed"), after.flat().join(" "));
  assert.equal(without("added"), before.flat().join(" "));
  assert.equal(marked.length, 2);
});

test("a word in several pieces is one word with one place", () => {
  const [line] = wordsOnPage([
    { text: "Hel", x: 10, y: 50, width: 15, size: 10 }, { text: "lo there", x: 25, y: 50, width: 40, size: 10 },
  ], 0);
  assert.deepEqual(line.map((word) => [word.text, word.box.x, word.box.width]), [["Hello", 10, 25], ["there", 40, 25]]);
});
