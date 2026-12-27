import assert from "node:assert/strict";
import { test } from "node:test";
import { cellPlace, columnName, readCsv, readLook, showNumber } from "../app/lib/docs/cells.ts";
import { sheetParts } from "../app/lib/docs/writeSheet.ts";
import { asNumber, readTable } from "../app/lib/pdf/tables.ts";

const at = (text: string, x: number, y: number) => ({ text, x, y, width: text.length * 5, size: 10 });

test("columns are found by the space between them", () => {
  assert.deepEqual(readTable([
    at("Prices for 2027, all of them", 50, 40),
    at("Item", 50, 70), at("Amount", 200, 70), at("Price", 300, 70),
    at("Desk", 50, 90), at("lamp", 73, 90), at("2", 220, 91), at("1,200.50", 290, 90),
    at("Chair", 50, 110), at("80", 310, 110),
  ]), [
    ["Prices for 2027, all of them", "", ""], ["Item", "Amount", "Price"], ["Desk lamp", "2", "1,200.50"], ["Chair", "", "80"],
  ]);
});

test("only real numbers become numbers", () => {
  assert.deepEqual(["1,200.50", "-3", "(40)", "007", "12-05-2027", "1.2.3", "0.5", "12,34,567"].map(asNumber), [1200.5, -3, -40, null, null, null, 0.5, 1234567]);
});

test("a sheet holds numbers and safe text", () => {
  const sheet = sheetParts([{ name: "a/b", rows: [["<x>", "1,200.50"]] }])["xl/worksheets/sheet1.xml"];
  assert.ok(sheet.includes("&lt;x&gt;") && sheet.includes('<c r="B1" s="3"><v>1200.5</v></c>'));
});

test("numbers look as they do in Excel", () => {
  const show = (value: number, pattern: string) => showNumber(value, readLook(200, pattern));
  assert.equal(show(1234.5, '"$"#,##0.00'), "$1,234.50");
  assert.equal(show(-1234.5, "#,##0"), "-1,235");
  assert.equal(show(0.256, "0.0%"), "25.6%");
  assert.equal(show(46383, "dd/mm/yyyy"), "2026-12-27");
  assert.equal(show(46383.75, "yyyy-mm-dd hh:mm"), "2026-12-27 18:00");
  assert.equal(show(5, "[$€-2] #,##0"), "€ 5");
  assert.equal(showNumber(0.1 + 0.2, readLook(0)), "0.3");
});

test("places and tables stored as text are read", () => {
  assert.deepEqual(cellPlace("AB12"), { column: 27, row: 11 });
  assert.equal(columnName(27), "AB");
  assert.deepEqual(readCsv('a;"b ""c""; d"\r\n1;2\r\n'), [["a", 'b "c"; d'], ["1", "2"]]);
});
