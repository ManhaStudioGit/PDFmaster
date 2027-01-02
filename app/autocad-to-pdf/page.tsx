"use client";

import { ChevronLeft, ChevronRight, Info } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import DrawingView from "./DrawingView";
import Button from "../components/ui/Button";
import { Choices, SelectField, Switch } from "../components/ui/Controls";
import FileNameField from "../components/ui/FileNameField";
import Notice from "../components/ui/Notice";
import FinishedView from "../components/workspace/FinishedView";
import ToolStart from "../components/workspace/ToolStart";
import { ActionBar, CanvasBar, Fact, PageToolButton, PanelTitle, SaveButton, Tip, Warning, WorkArea, secondAction } from "../components/workspace/Workspace";
import { openDrawing, type OpenDrawing } from "../lib/cad/drawing.ts";
import { sheetToJpg } from "../lib/cad/paint.ts";
import { cutPage, findPages, longSide } from "../lib/cad/pages.ts";
import { PAPERS, RATIOS, knowsUnits, millimetersOf, pixelsFor, placeOnPaper, ratioThatFits, type Direction, type Paper, type PaperSettings, type Placement } from "../lib/cad/paper.ts";
import type { Bounds, Shapes } from "../lib/cad/shapes.ts";
import { FILE_KINDS } from "../lib/fileKinds";
import { count, formatSize, safeFileName } from "../lib/pageOrder";
import { ReadableError, describeError } from "../lib/pdfErrors";
import { findTool } from "../lib/tools";
import { useOneFile } from "../lib/useOneFile";
import { useSavedFile } from "../lib/useSavedFile";
import { zipFiles } from "../lib/zipFiles";

const TOOL = findTool("/autocad-to-pdf");
const STEPS = [
  { title: "Choose a drawing", text: "Pick a DWG or DXF file, or drop it on the page." },
  { title: "Set up the paper", text: "Zoom in to check the lines. Choose the paper, the direction and the colors." },
  { title: "Save", text: "Get a PDF with sharp lines, or a JPG in the resolution you need." },
];
const QUESTIONS = [
  { title: "Is my drawing uploaded?", text: "No. The tool runs in your browser, so the drawing stays on your device." },
  { title: "Do I need AutoCAD?", text: "No. Files saved by AutoCAD from Release 11 up to the newest version open here, and so do most files from other CAD programs." },
  { title: "Will it look the same?", text: "Lines, hatches, sizes and sheets do. Text can look a little different, because the fonts on your computer can't be read here." },
];
/** The name of the model among the sheets. */
const MODEL = "";
const EMPTY = "Nothing was found in this drawing. It is empty, or the file is damaged.";
const FAILED = "The drawing couldn't be saved. It may be too large for this device. Try a smaller paper or a lower resolution.";

const RESOLUTIONS = [{ dpi: 96, label: "Screen" }, { dpi: 150, label: "Everyday print" }, { dpi: 300, label: "Sharp print" }, { dpi: 600, label: "Finest lines" }];
/** What browsers can draw at most. */
const canDraw = ({ width, height }: { width: number; height: number }) => Math.max(width, height) <= 16384 && width * height <= 200e6;

const LEFT_OUT: Record<string, string> = { RasterImage: "picture", Underlay: "attached page", Insert: "attached drawing", Ole2Frame: "embedded object" };
const listOf = (leftOut: Shapes["leftOut"]) => Object.entries(leftOut).map(([kind, number]) => count(number, LEFT_OUT[kind] ?? "other object")).join(", ");

export default function AutocadToPdfPage() {
  const [sheet, setSheet] = useState(MODEL);
  const [shapes, setShapes] = useState<Shapes | null>(null);
  const [loading, setLoading] = useState(false);
  const [paper, setPaper] = useState<Paper>("a4");
  const [direction, setDirection] = useState<Direction>("auto");
  const [fit, setFit] = useState(true);
  const [ratio, setRatio] = useState(100);
  const [colors, setColors] = useState<"color" | "black">("color");
  const [format, setFormat] = useState<"pdf" | "jpg">("pdf");
  const [dpi, setDpi] = useState("300");
  const [all, setAll] = useState(false);
  const [apart, setApart] = useState(true);
  const [page, setPage] = useState(0);
  const [which, setWhich] = useState<"all" | "one">("all");
  const [single, setSingle] = useState(false);
  const [result, setResult] = useState({ name: "", sheets: 0 });
  const open = useRef<OpenDrawing | null>(null);
  useEffect(() => () => open.current?.close(), []);

  const opened = useOneFile({
    wrongKind: "isn't a DWG or DXF drawing. Files that end in .cad come from other programs. Export them as DXF there first",
    failed: "This drawing couldn't be opened. Try another copy of the file.",
    read: async (file) => {
      open.current?.close();
      const drawing = await openDrawing(file);
      open.current = drawing;
      // Most drawings have unused sheets, and a few have only sheets.
      for (const name of [MODEL, ...drawing.sheets.map((entry) => entry.name)]) {
        const first = await drawing.draw(name);
        if (first.empty) continue;
        setSheet(name);
        setShapes(first);
        setLoading(false);
        setFit(true);
        setAll(false);
        setApart(true);
        setPage(0);
        setWhich("all");
        setSingle(false);
        return drawing;
      }
      throw new ReadableError(EMPTY);
    },
  });
  const { file, content: drawing, errors, setErrors, name } = opened;
  const saved = useSavedFile(setErrors);

  const settings = useMemo((): PaperSettings => ({ paper, direction, fit, ratio }), [paper, direction, fit, ratio]);
  const realOf = (wanted: string) => {
    if (!drawing || wanted === MODEL) return millimetersOf(drawing?.units ?? 0);
    return drawing.sheets.find((entry) => entry.name === wanted)?.inches ? 25.4 : 1;
  };
  const real = realOf(sheet);
  // Many drawings have all their pages side by side in one view.
  const pages = useMemo(() => (shapes ? findPages(shapes) : []), [shapes]);
  const split = apart && pages.length > 1;
  const shown = useMemo(() => (shapes && split ? cutPage(shapes, pages[page] ?? pages[0]) : shapes), [shapes, split, pages, page]);
  const linesOf = (found: Shapes, parts: Bounds[], wanted: string) => ({ page: parts.length ? Math.max(...parts.map(longSide)) : longSide(found.bounds), sheet: wanted !== MODEL });
  const place = useMemo(() => shapes && shown && placeOnPaper(shown.bounds, real, settings, linesOf(shapes, pages, sheet)), [shapes, shown, pages, real, settings, sheet]);

  const close = () => {
    open.current?.close();
    open.current = null;
    opened.close();
    saved.clear();
    setShapes(null);
  };

  if (!file || !drawing || !shapes || !shown || !place) {
    return (
      <ToolStart
        tool={TOOL} intro="Turn DWG and DXF drawings into PDF or JPG files." steps={STEPS} questions={QUESTIONS}
        next={["/compress", "/merge", "/pdf-to-jpg", "/watermark"]}
        upload={{ title: "Drop a drawing here", description: "Choose one DWG or DXF file.", accept: FILE_KINDS.drawings, opening: opened.opening, errors, onFiles: opened.open, onCancel: close }}
      />
    );
  }

  const blackOnly = colors === "black";
  const jpg = format === "jpg";
  const several = all && drawing.sheets.length > 1;
  /** More than one page comes out. */
  const many = several || (split && which === "all");
  const zipped = many && (jpg || single);
  const ending = zipped ? ".zip" : jpg ? ".jpg" : ".pdf";
  const pixels = pixelsFor(place, Number(dpi));
  const tooLarge = jpg && !canDraw(pixels);

  if (saved.finished) {
    const words = count(result.sheets, "page");
    const packed = zipped && result.sheets > 1;
    return (
      <FinishedView
        tool={TOOL} {...saved.finished} fileName={result.name} kind={packed ? "ZIP file" : jpg ? "JPG" : "PDF"}
        contents={jpg && !packed ? `${pixels.width} × ${pixels.height} pixels` : words} pages={[]} backLabel="Back to the drawing" onBack={saved.clear} onNewFile={close}
      >
        {packed && <p className="text-muted">Open the ZIP file to get your files, one for each page.</p>}
      </FinishedView>
    );
  }

  const choose = async (wanted: string) => {
    setSheet(wanted);
    setLoading(true);
    try {
      const next = await drawing.draw(wanted);
      // A drawing that was closed meanwhile never answers.
      setShapes(next);
      setPage(0);
      if (!fit) setRatio(ratioThatFits(apart ? findPages(next)[0] ?? next.bounds : next.bounds, realOf(wanted), settings));
    } catch (error) {
      setErrors([describeError(error, FAILED)]);
    }
    setLoading(false);
  };
  const changeFit = (on: boolean) => {
    setFit(on);
    if (!on) setRatio(ratioThatFits(shown.bounds, real, settings));
  };

  const save = () => saved.save(async (report) => {
    const wanted = several ? drawing.sheets.map((entry) => entry.name) : [sheet];
    const sheets: { name: string; shapes: Shapes; place: Placement }[] = [];
    for (const entry of wanted) {
      const found = await drawing.draw(entry);
      if (found.empty) continue;
      const parts = entry === sheet ? pages : findPages(found);
      const lines = linesOf(found, parts, entry);
      const views = apart && parts.length > 1 ? parts.flatMap((part, index) => (several || which === "all" || index === page ? [{ part, number: index + 1 }] : [])) : [{ part: null, number: 0 }];
      for (const { part, number } of views) {
        const cut = part ? cutPage(found, part) : found;
        sheets.push({ name: [name, several && entry, number > 0 && `page-${number}`].filter(Boolean).join("-"), shapes: cut, place: placeOnPaper(cut.bounds, realOf(entry), settings, lines) });
      }
    }
    if (sheets.length === 0) throw new ReadableError("These sheets are empty. Choose another view.");
    const pack = zipped && sheets.length > 1;
    const last = pack ? ".zip" : jpg ? ".jpg" : ".pdf";
    setResult({ name: safeFileName(sheets.length === 1 ? sheets[0].name : name, "drawing", last), sheets: sheets.length });
    const { sheetsToPdf } = await import("../lib/cad/pdf.ts");
    if (!jpg && !pack) return sheetsToPdf(sheets, blackOnly, name);
    const files = [];
    for (const [index, entry] of sheets.entries()) {
      report(index + 1, sheets.length);
      const data = jpg ? await sheetToJpg(entry.shapes, entry.place, Number(dpi), blackOnly) : await sheetsToPdf([entry], blackOnly, entry.name);
      files.push({ name: safeFileName(entry.name, "drawing", jpg ? ".jpg" : ".pdf"), data });
    }
    return pack ? zipFiles(files) : files[0].data;
  }, FAILED);

  const views = [{ value: MODEL, label: "Model" }, ...drawing.sheets.map((entry) => ({ value: entry.name, label: entry.name }))];
  const label = sheet === MODEL ? "Model" : sheet;
  const missing = listOf(shapes.leftOut);

  return (
    <WorkArea
      tool={TOOL} saving={saved.saving} settingsBelow
      settings={(
        <>
          {(views.length > 1 || pages.length > 1) && (
            <div className="flex flex-col gap-4">
              <PanelTitle>What to save</PanelTitle>
              {views.length > 1 && <SelectField label="View" value={sheet} options={views} onChange={(value) => void choose(value)} />}
              {drawing.sheets.length > 1 && <Switch label="Save all sheets" hint={jpg ? "One picture for each" : "One page for each"} checked={all} onChange={setAll} />}
              {pages.length > 1 && <Switch label="Separate the pages" hint={`${pages.length} stand side by side here`} checked={apart} onChange={setApart} />}
              {split && !several && (
                <Choices label="Pages to save" columns={2} value={which} onChange={setWhich} options={[{ value: "all", label: `All ${pages.length}` }, { value: "one", label: `Only page ${page + 1}` }]} />
              )}
            </div>
          )}
          <div className="flex flex-col gap-5">
            <PanelTitle>Paper</PanelTitle>
            <SelectField
              label="Size" value={paper} onChange={setPaper}
              options={(Object.keys(PAPERS) as Paper[]).map((value) => ({ value, label: `${PAPERS[value].label}, ${PAPERS[value].sides.map(Math.round).join(" × ")} mm` }))}
            />
            <Choices
              label="Direction" columns={3} value={direction} onChange={setDirection}
              options={[{ value: "auto", label: "Best fit" }, { value: "upright", label: "Upright" }, { value: "sideways", label: "Sideways" }]}
            />
            <Switch label="Fit to page" hint="As large as the paper allows" checked={fit} onChange={changeFit} />
            {!fit && <SelectField label="Scale" value={`${ratio}`} onChange={(value) => setRatio(Number(value))} options={RATIOS.map((value) => ({ value: `${value}`, label: `1:${value}` }))} />}
            {!fit && sheet === MODEL && !knowsUnits(drawing.units) && <Tip icon={Info}>This drawing doesn&apos;t say what its units are. They are taken as millimeters.</Tip>}
            {place.cut && <Warning>The drawing is larger than the paper at this scale. What is outside gets cut off.</Warning>}
          </div>
          <div>
            <PanelTitle>Colors</PanelTitle>
            <div className="mt-3">
              <Choices label="Colors" hideLabel columns={2} value={colors} onChange={setColors} options={[{ value: "color", label: "Color" }, { value: "black", label: "Black only" }]} />
            </div>
          </div>
          <div className="flex flex-col gap-5">
            <PanelTitle>Your new file</PanelTitle>
            <Choices label="Save as" columns={2} value={format} onChange={setFormat} options={[{ value: "pdf", label: "PDF" }, { value: "jpg", label: "JPG" }]} />
            {!jpg && many && <Switch label="A file for each page" hint="Together in one ZIP file" checked={single} onChange={setSingle} />}
            {jpg && <SelectField label="Resolution" value={dpi} onChange={setDpi} options={RESOLUTIONS.map((entry) => ({ value: `${entry.dpi}`, label: `${entry.label}, ${entry.dpi} dpi` }))} />}
            {tooLarge && <Warning>That is too large for a browser. Choose a lower resolution or a smaller paper.</Warning>}
            <FileNameField value={name} onChange={opened.setName} extension={ending} />
            <dl>
              <Fact label="Paper">{Math.round(place.width)} × {Math.round(place.height)} mm</Fact>
              {jpg && <Fact label="Picture">{pixels.width} × {pixels.height}</Fact>}
              <Fact label="Drawing">{formatSize(file.size)}</Fact>
            </dl>
          </div>
          {shapes.full && <Warning>This drawing is very large, so part of it is missing. Save one sheet instead of the whole model.</Warning>}
          {missing && <Warning>Not included: {missing}. They are stored outside this file, or in a form browsers can&apos;t read.</Warning>}
          {shapes.fonts.length > 0 && <Tip icon={Info}>The fonts of this drawing are not in the file, so its text is drawn in similar ones. Letters of Bangla, Arabic or Chinese can show as boxes.</Tip>}
          <Button onClick={close} className="self-start md:hidden">Start over</Button>
        </>
      )}
      actions={(
        <ActionBar name={several ? count(drawing.sheets.length, "sheet") : split ? which === "all" ? count(pages.length, "page") : `Page ${page + 1}` : label} detail={`${PAPERS[paper].label}, ${jpg ? `JPG, ${dpi} dpi` : "PDF"}`}>
          <Button kind="bar-quiet" onClick={close} disabled={saved.saving} className={secondAction}>Start over</Button>
          <SaveButton saving={saved.saving} progress={saved.progress} unit="Page" disabled={loading || tooLarge || (shapes.empty && !several)} onClick={() => void save()}>
            {`Save ${jpg ? many ? "pictures" : "JPG" : zipped ? "PDFs" : "PDF"}`}
          </SaveButton>
        </ActionBar>
      )}
    >
      <section aria-label="Drawing" className="flex min-w-0 flex-1 flex-col bg-canvas max-md:flex-none">
        {errors.length > 0 && <div className="flex-none px-4 pt-4 lg:px-7"><Notice messages={errors} onClose={() => setErrors([])} /></div>}
        <CanvasBar>
          <span className="min-w-0 flex-1 truncate font-semibold">{file.name}</span>
          <span role="status" className="flex-none truncate text-muted">{shapes.empty ? "This sheet is empty" : split ? `${label}, page ${page + 1} of ${pages.length}` : label}</span>
          {split && (
            <div role="group" aria-label="Pages" className="flex flex-none">
              <PageToolButton icon={ChevronLeft} label="Previous" disabled={page === 0} onClick={() => setPage(page - 1)} />
              <PageToolButton icon={ChevronRight} label="Next" disabled={page >= pages.length - 1} onClick={() => setPage(page + 1)} />
            </div>
          )}
        </CanvasBar>
        <DrawingView key={`${sheet} ${split ? page : "all"}`} shapes={shown} place={place} blackOnly={blackOnly} loading={loading} label={`${label} on ${PAPERS[paper].label} paper`} />
      </section>
    </WorkArea>
  );
}
