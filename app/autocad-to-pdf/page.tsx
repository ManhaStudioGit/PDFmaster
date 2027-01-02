"use client";

import { Info } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import DrawingView from "./DrawingView";
import Button from "../components/ui/Button";
import { Choices, SelectField, Switch } from "../components/ui/Controls";
import FileNameField from "../components/ui/FileNameField";
import Notice from "../components/ui/Notice";
import FinishedView from "../components/workspace/FinishedView";
import ToolStart from "../components/workspace/ToolStart";
import { ActionBar, CanvasBar, Fact, PanelTitle, SaveButton, Tip, Warning, WorkArea, secondAction } from "../components/workspace/Workspace";
import { openDrawing, type OpenDrawing } from "../lib/cad/drawing.ts";
import { sheetToJpg } from "../lib/cad/paint.ts";
import { PAPERS, RATIOS, knowsUnits, millimetersOf, pixelsFor, placeOnPaper, ratioThatFits, type Direction, type Paper, type PaperSettings } from "../lib/cad/paper.ts";
import type { Shapes } from "../lib/cad/shapes.ts";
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
  const place = useMemo(() => shapes && placeOnPaper(shapes.bounds, real, settings), [shapes, real, settings]);

  const close = () => {
    open.current?.close();
    open.current = null;
    opened.close();
    saved.clear();
    setShapes(null);
  };

  if (!file || !drawing || !shapes || !place) {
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
  const ending = !jpg ? ".pdf" : several ? ".zip" : ".jpg";
  const pixels = pixelsFor(place, Number(dpi));
  const tooLarge = jpg && !canDraw(pixels);

  if (saved.finished) {
    const words = count(result.sheets, "sheet");
    return (
      <FinishedView
        tool={TOOL} {...saved.finished} fileName={result.name} kind={!jpg ? "PDF" : several ? "ZIP file" : "JPG"}
        contents={jpg && !several ? `${pixels.width} × ${pixels.height} pixels` : words} pages={[]} backLabel="Back to the drawing" onBack={saved.clear} onNewFile={close}
      >
        {jpg && several && <p className="text-muted">Open the ZIP file to get your pictures.</p>}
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
      if (!fit) setRatio(ratioThatFits(next.bounds, realOf(wanted), settings));
    } catch (error) {
      setErrors([describeError(error, FAILED)]);
    }
    setLoading(false);
  };
  const changeFit = (on: boolean) => {
    setFit(on);
    if (!on) setRatio(ratioThatFits(shapes.bounds, real, settings));
  };

  const save = () => saved.save(async (report) => {
    const wanted = several ? drawing.sheets.map((entry) => entry.name) : [sheet];
    const sheets = [];
    for (const entry of wanted) {
      const found = await drawing.draw(entry);
      if (!found.empty) sheets.push({ name: entry, shapes: found, place: placeOnPaper(found.bounds, realOf(entry), settings) });
    }
    if (sheets.length === 0) throw new ReadableError("These sheets are empty. Choose another view.");
    setResult({ name: safeFileName(name, "drawing", ending), sheets: sheets.length });
    if (!jpg) {
      const { sheetsToPdf } = await import("../lib/cad/pdf.ts");
      return sheetsToPdf(sheets, blackOnly, name);
    }
    const pictures = [];
    for (const [index, entry] of sheets.entries()) {
      report(index + 1, sheets.length);
      pictures.push({ name: safeFileName(`${name}-${entry.name}`, "drawing", ".jpg"), data: await sheetToJpg(entry.shapes, entry.place, Number(dpi), blackOnly) });
    }
    return several ? zipFiles(pictures) : pictures[0].data;
  }, FAILED);

  const views = [{ value: MODEL, label: "Model" }, ...drawing.sheets.map((entry) => ({ value: entry.name, label: entry.name }))];
  const label = sheet === MODEL ? "Model" : sheet;
  const missing = listOf(shapes.leftOut);

  return (
    <WorkArea
      tool={TOOL} saving={saved.saving} settingsBelow
      settings={(
        <>
          {views.length > 1 && (
            <div className="flex flex-col gap-4">
              <PanelTitle>What to save</PanelTitle>
              <SelectField label="View" value={sheet} options={views} onChange={(value) => void choose(value)} />
              {drawing.sheets.length > 1 && <Switch label="Save all sheets" hint={jpg ? "One picture for each" : "One page for each"} checked={all} onChange={setAll} />}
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
        <ActionBar name={several ? count(drawing.sheets.length, "sheet") : label} detail={`${PAPERS[paper].label}, ${jpg ? `JPG, ${dpi} dpi` : "PDF"}`}>
          <Button kind="bar-quiet" onClick={close} disabled={saved.saving} className={secondAction}>Start over</Button>
          <SaveButton saving={saved.saving} progress={saved.progress} unit="Sheet" disabled={loading || tooLarge || (shapes.empty && !several)} onClick={() => void save()}>
            {`Save ${jpg ? several ? "pictures" : "JPG" : "PDF"}`}
          </SaveButton>
        </ActionBar>
      )}
    >
      <section aria-label="Drawing" className="flex min-w-0 flex-1 flex-col bg-canvas max-md:flex-none">
        {errors.length > 0 && <div className="flex-none px-4 pt-4 lg:px-7"><Notice messages={errors} onClose={() => setErrors([])} /></div>}
        <CanvasBar>
          <span className="min-w-0 flex-1 truncate font-semibold">{file.name}</span>
          <span role="status" className="flex-none truncate text-muted">{shapes.empty ? "This sheet is empty" : label}</span>
        </CanvasBar>
        <DrawingView key={sheet} shapes={shapes} place={place} blackOnly={blackOnly} loading={loading} label={`${label} on ${PAPERS[paper].label} paper`} />
      </section>
    </WorkArea>
  );
}
