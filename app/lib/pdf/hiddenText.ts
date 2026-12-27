import {
  PDFHexString, PDFNumber, PDFOperator, PDFOperatorNames, PDFString, TextRenderingMode, beginText, endText, popGraphicsState, pushGraphicsState,
  setFontAndSize, setTextMatrix, setTextRenderingMode, type PDFDocument, type PDFPage, type PDFRef,
} from "pdf-lib";
import { getPageView, toPdfAngle, type Box } from "./geometry.ts";

/** A word found in a picture of the page, in points from the top left corner. */
export type FoundWord = { text: string; box: Box; /** Where the letters stand. */ baseline: number };

/** A font with one empty letter, made by the Tesseract project (Apache License 2.0). It is only used for text that isn't drawn. */
const EMPTY_FONT = "AAEAAAAKAIAAAwAgT1MvMlbeyJQAAAEoAAAAYGNtYXAACgA0AAABkAAAAB5nbHlmFSJBJAAAAbgAAAAYaGVhZAt48WUAAACsAAAANmhoZWEMAgQCAAAA5AAAACRobXR4BAAAAAAAAYgAAAAIbG9jYQAMAAAAAAGwAAAABm1heHAABAAFAAABCAAAACBuYW1l8usW2gAAAdAAAABLcG9zdAABAAEAAAIcAAAAIAABAAAAAQAAsJRxEF8PPPUEBwgAAAAAAM+a/G4AAAAA1MOn8gAAAAAEAAgAAAAAEAACAAAAAAAAAAEAAAgA//8AAAQAAAAAAAQAAAEAAAAAAAAAAAAAAAAAAAACAAEAAAACAAQAAQAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAwAAAZAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAQABAAAAAAAAAAAAAAAAAAAAAAAAAAAAR09PRwBAAAAAAAAB//8AAAABAAGAAAAAAAAAAAAAAAAAAAABAAAAAAAABAAAAAAAAAIAAQAAAAAAFAADAAAAAAAUAAYACgAAAAAAAAAAAAAAAAAMAAAAAQAAAAAEAAgAAAMAADEhESEEAPwACAAAAAADACoAAAADAAAABQAWAAAAAQAAAAAABQALABYAAwABBAkABQAWAAAAVgBlAHIAcwBpAG8AbgAgADEALgAwVmVyc2lvbiAxLjAAAAEAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAA=";
/** Every letter of the font is half as wide as it is high. */
const LETTER_WIDTH = 0.5;

/** Each code stands for the letter with the same number, so any language can be searched and copied. */
const LETTER_MAP = `/CIDInit /ProcSet findresource begin
12 dict begin
begincmap
/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def
/CMapName /Adobe-Identity-UCS def
/CMapType 2 def
1 begincodespacerange
<0000> <FFFF>
endcodespacerange
1 beginbfrange
<0000> <FFFF> <0000>
endbfrange
endcmap
CMapName currentdict /CMap defineresource pop
end
end`;

/** Adds the empty font to a file. Use it for all pages. */
export function addEmptyFont({ context }: PDFDocument): PDFRef {
  const name = "GlyphLessFont";
  const file = Uint8Array.from(atob(EMPTY_FONT), (letter) => letter.charCodeAt(0));
  // All 65,536 codes show the empty letter, which has number 1.
  const letters = new Uint8Array(0x20000).map((_, index) => index % 2);
  const descriptor = context.register(context.obj({
    Type: "FontDescriptor", FontName: name, Flags: 5, FontBBox: [0, 0, 500, 1000], ItalicAngle: 0, Ascent: 1000, Descent: -1, CapHeight: 1000, StemV: 80,
    FontFile2: context.register(context.flateStream(file, { Length1: file.length })),
  }));
  const letterFont = context.register(context.obj({
    Type: "Font", Subtype: "CIDFontType2", BaseFont: name, DW: LETTER_WIDTH * 1000, FontDescriptor: descriptor,
    CIDSystemInfo: { Registry: PDFString.of("Adobe"), Ordering: PDFString.of("Identity"), Supplement: 0 },
    CIDToGIDMap: context.register(context.flateStream(letters)),
  }));
  return context.register(context.obj({
    Type: "Font", Subtype: "Type0", BaseFont: name, Encoding: "Identity-H", DescendantFonts: [letterFont],
    ToUnicode: context.register(context.flateStream(LETTER_MAP)),
  }));
}

const toHex = (text: string) => Array.from({ length: text.length }, (_, index) => text.charCodeAt(index).toString(16).padStart(4, "0")).join("");

/** Lays text over a scanned page. It can't be seen, but it can be searched, marked and copied. */
export function addHiddenText(page: PDFPage, font: PDFRef, words: FoundWord[]) {
  const view = getPageView(page);
  const key = page.node.newFontDictionary("Hidden", font);
  const angle = (toPdfAngle(view, 0).angle * Math.PI) / 180;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  page.pushOperators(
    pushGraphicsState(), beginText(), setTextRenderingMode(TextRenderingMode.Invisible),
    ...words.flatMap(({ text, box, baseline }) => {
      const size = Math.max(1, box.height / view.unit);
      const { x, y } = view.toPdf({ x: box.x, y: baseline });
      // The letters are stretched until the word is as wide as in the picture.
      const stretch = (box.width / view.unit / (text.length * LETTER_WIDTH * size)) * 100;
      return [
        setFontAndSize(key, size),
        PDFOperator.of(PDFOperatorNames.SetTextHorizontalScaling, [PDFNumber.of(Math.round(stretch * 100) / 100)]),
        setTextMatrix(cos, sin, -sin, cos, x, y),
        PDFOperator.of(PDFOperatorNames.ShowText, [PDFHexString.of(toHex(`${text} `))]),
      ];
    }),
    endText(), popGraphicsState(),
  );
}
