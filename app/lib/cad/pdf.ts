import { PDFDocument } from "pdf-lib";
import { lineWidth, type Placement } from "./paper.ts";
import { PAINT, inkOf, tracePaths, type Shapes } from "./shapes.ts";

const POINTS = 72 / 25.4;
/** A thousandth of a point is finer than any printer. */
const number = (value: number) => `${Math.round(value * 1000) / 1000}`;

/** Text that is written in pieces, because one long string would take too much memory. */
class Writer {
  private parts: Uint8Array[] = [];
  private words: string[] = [];
  private encoder = new TextEncoder();

  add(words: string) {
    this.words.push(words);
    if (this.words.length > 50_000) this.flush();
  }
  private flush() {
    this.parts.push(this.encoder.encode(`${this.words.join("\n")}\n`));
    this.words = [];
  }
  bytes() {
    this.flush();
    const all = new Uint8Array(this.parts.reduce((sum, part) => sum + part.length, 0));
    let at = 0;
    for (const part of this.parts) {
      all.set(part, at);
      at += part.length;
    }
    return all;
  }
}

/** Adds a sheet with real lines, so it stays sharp at any zoom. */
function addSheet(doc: PDFDocument, shapes: Shapes, place: Placement, blackOnly: boolean) {
  const page = doc.addPage([place.width * POINTS, place.height * POINTS]);
  const out = new Writer();
  const strengths = new Map<number, string>();
  const strengthOf = (opacity: number) => {
    const known = strengths.get(opacity);
    if (known) return known;
    const name = page.node.newExtGState("Strength", doc.context.obj({ Type: "ExtGState", ca: opacity, CA: opacity })).asString().slice(1);
    strengths.set(opacity, name);
    return name;
  };
  const x = (value: number) => number((place.x + value * place.scale) * POINTS);
  const y = (value: number) => number((place.height - place.y + value * place.scale) * POINTS);

  if (shapes.clip) {
    const { left, right, bottom, top } = shapes.clip;
    out.add(`${x(left)} ${y(bottom)} ${number((right - left) * place.scale * POINTS)} ${number((top - bottom) * place.scale * POINTS)} re W n`);
  }
  out.add("1 J 1 j");
  let before = { ink: "", width: "", strength: 1 };
  let finish = "";
  tracePaths(shapes, (paint, look) => {
    if (finish) out.add(finish);
    const style = shapes.looks[look];
    const color = inkOf(style, paint, blackOnly).map(number).join(" ");
    const ink = `${color} rg ${color} RG`;
    const lines = paint === PAINT.stroke || paint === PAINT.dot;
    const width = lines ? `${number(lineWidth(style.millimeters, place) * POINTS)} w` : paint === PAINT.mesh ? "0.1 w" : before.width;
    const strength = paint === PAINT.cover ? 1 : Math.round(style.opacity * 100) / 100;
    if (ink !== before.ink) out.add(ink);
    if (width !== before.width) out.add(width);
    if (strength !== before.strength) out.add(`/${strengthOf(strength)} gs`);
    before = { ink, width, strength };
    finish = lines ? "S" : paint === PAINT.mesh ? "B" : "f";
    return {
      move: paint === PAINT.dot ? (a, b) => out.add(`${x(a)} ${y(b)} m ${x(a)} ${y(b)} l`) : (a, b) => out.add(`${x(a)} ${y(b)} m`),
      line: (a, b) => out.add(`${x(a)} ${y(b)} l`),
      curve: (a, b, c, d, e, f) => out.add(`${x(a)} ${y(b)} ${x(c)} ${y(d)} ${x(e)} ${y(f)} c`),
      close: () => out.add("h"),
    };
  });
  if (finish) out.add(finish);
  const { context } = doc;
  page.node.addContentStream(context.register(context.flateStream(out.bytes())));
}

export async function sheetsToPdf(sheets: { shapes: Shapes; place: Placement }[], blackOnly: boolean, title: string) {
  const doc = await PDFDocument.create();
  doc.setTitle(title);
  doc.setCreator("ManhaTools");
  for (const { shapes, place } of sheets) addSheet(doc, shapes, place, blackOnly);
  return doc.save();
}
