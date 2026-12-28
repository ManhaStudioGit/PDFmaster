import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { SEARCH_TEXTS } from "../app/lib/searchTexts.ts";

const tools = [...readFileSync("app/lib/tools.ts", "utf8").matchAll(/href: "(\/[^"]+)"/g)].map(([, href]) => href);

test("every tool has its own text for search engines", () => {
  assert.deepEqual(Object.keys(SEARCH_TEXTS).sort(), [...new Set(tools)].sort());
  for (const key of ["title", "description"] as const) {
    assert.equal(new Set(Object.values(SEARCH_TEXTS).map((texts) => texts[key])).size, tools.length);
  }
});

test("search engines can show the texts without cutting them off", () => {
  for (const [href, { title, description }] of Object.entries(SEARCH_TEXTS)) {
    assert.ok(title.length < 48, `${href}: title`);
    assert.ok(description.length > 80 && description.length < 160, `${href}: description`);
  }
});
