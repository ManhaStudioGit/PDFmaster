import type { Bounds } from "./shapes.ts";

/** Short and long side in millimeters. */
export const PAPERS = {
  a4: { label: "A4", sides: [210, 297] },
  a3: { label: "A3", sides: [297, 420] },
  a2: { label: "A2", sides: [420, 594] },
  a1: { label: "A1", sides: [594, 841] },
  a0: { label: "A0", sides: [841, 1189] },
  letter: { label: "US Letter", sides: [215.9, 279.4] },
  legal: { label: "US Legal", sides: [215.9, 355.6] },
  tabloid: { label: "US Tabloid", sides: [279.4, 431.8] },
  archd: { label: "Arch D", sides: [609.6, 914.4] },
  arche: { label: "Arch E", sides: [914.4, 1219.2] },
} as const;
export type Paper = keyof typeof PAPERS;
export type Direction = "auto" | "upright" | "sideways";
export type PaperSettings = {
  paper: Paper;
  direction: Direction;
  fit: boolean;
  /** 50 means 1:50. Only counts without `fit`. */
  ratio: number;
};

/** Where a view goes on its sheet of paper. Millimeters from the top left corner. */
export type Placement = {
  width: number;
  height: number;
  /** Millimeters of paper for one unit of the drawing. */
  scale: number;
  /** The place of the point 0, 0 of the shapes. */
  x: number;
  y: number;
  /** Some of the drawing is outside the paper. */
  cut: boolean;
  /** Makes lines thinner on small paper, as a smaller print would. */
  weight: number;
};

const MARGIN = 10;
/** Lines look right on A3 as they are. */
const USUAL_SIDE = 420;

/** Millimeters in one unit of the model, by the numbers AutoCAD uses. */
const UNITS: Record<number, number> = { 1: 25.4, 2: 304.8, 4: 1, 5: 10, 6: 1000, 7: 1e6, 8: 25.4e-6, 9: 0.0254, 10: 914.4, 13: 0.001, 14: 100, 15: 10_000, 16: 100_000 };
/** Nobody knows the size of a unit when the drawing doesn't say. Millimeters are the best guess. */
export const millimetersOf = (units: number) => UNITS[units] ?? 1;
export const knowsUnits = (units: number) => units in UNITS;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** What is known about the lines of a view. */
export type Lines = {
  /** The long side of one page of the drawing, in its units. Several pages can stand side by side. */
  page: number;
  /** A sheet that was prepared for printing. The width of its lines belongs to its own size. */
  sheet: boolean;
};

/** Sheets are between A4 and A0. Others were drawn in another scale. */
const SHEET_SIDES = [297, 1189] as const;

/** `real` is how many millimeters one unit of the drawing stands for. */
export function placeOnPaper({ left, right, bottom, top }: Bounds, real: number, { paper, direction, fit, ratio }: PaperSettings, lines?: Lines): Placement {
  const wide = right - left;
  const high = top - bottom;
  const [short, long] = PAPERS[paper].sides;
  const sideways = direction === "sideways" || (direction === "auto" && wide > high);
  const width = sideways ? long : short;
  const height = sideways ? short : long;
  const room = { width: width - MARGIN * 2, height: height - MARGIN * 2 };
  // A single straight line has no height, and a point has no size at all.
  const largest = Math.min(wide > 0 ? room.width / wide : Infinity, high > 0 ? room.height / high : Infinity);
  const scale = !fit ? real / ratio : Number.isFinite(largest) ? largest : 1;
  const usual = clamp(long / USUAL_SIDE, 0.6, 1.6);
  const whole = Math.max(wide, high);
  const weight = !lines || !(lines.page > 0) || !(whole > 0) ? usual
    : lines.sheet ? (lines.page * scale) / clamp(lines.page * real, ...SHEET_SIDES)
    : usual * Math.min(1, lines.page / whole);
  return {
    width, height, scale,
    x: width / 2 - ((left + right) / 2) * scale,
    y: height / 2 + ((bottom + top) / 2) * scale,
    cut: wide * scale > width + 0.01 || high * scale > height + 0.01,
    weight,
  };
}

/** The width of lines that don't have their own, and the thinnest a printer shows, in millimeters. */
const USUAL_LINE = 0.25;
const THINNEST = 0.05;
export const lineWidth = (millimeters: number, { weight }: Placement) => Math.max(THINNEST, (millimeters || USUAL_LINE) * weight);

export const RATIOS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000];
/** The largest usual scale that still fits on the paper. */
export function ratioThatFits(bounds: Bounds, real: number, settings: PaperSettings) {
  const { scale } = placeOnPaper(bounds, real, { ...settings, fit: true });
  return RATIOS.find((ratio) => real / ratio <= scale * 1.0001) ?? RATIOS.at(-1)!;
}

export const pixelsFor = ({ width, height }: Pick<Placement, "width" | "height">, dpi: number) => ({ width: Math.round((width / 25.4) * dpi), height: Math.round((height / 25.4) * dpi) });
