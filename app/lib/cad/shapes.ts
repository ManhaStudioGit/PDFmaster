/** What the reader in `native/cad` finds in a file. */
export type Drawing = {
  /** Such as "AC1032". */
  version: string;
  /** What one unit of the model is, by the numbers of AutoCAD. 0 when the drawing doesn't say. */
  units: number;
  /** The sheets somebody prepared for printing. */
  sheets: { name: string; inches: boolean }[];
};

/** How a path is painted. `shapes.rs` has the same numbers. */
export const PAINT = { stroke: 0, fill: 1, cover: 2, mesh: 3, dot: 4, area: 5 } as const;
export const STEP = { move: 0, line: 1, curve: 2, close: 3 } as const;

/** Color, whether it is black on paper and white on a dark screen, strength, and the width of lines in millimeters. */
type PackedLook = [r: number, g: number, b: number, contrast: 0 | 1, opacity: number, millimeters: number];
export type Look = { rgb: [number, number, number]; contrast: boolean; opacity: number; millimeters: number };
export type Bounds = { left: number; bottom: number; right: number; top: number };

/** One view of a drawing, seen from above. The y axis points up. */
export type Shapes = {
  empty: boolean;
  /** The drawing was too large, so some of it is missing. */
  full: boolean;
  bounds: Bounds;
  looks: Look[];
  /** Fonts of the drawing that we don't have. */
  fonts: string[];
  /** Kinds of things that couldn't be shown, such as pictures in other files, and how many. */
  leftOut: Record<string, number>;
  /** Paint, look and number of steps of each path. */
  paths: Uint32Array;
  steps: Uint8Array;
  coords: Float32Array;
  /** Nothing outside of this is shown. */
  clip?: Bounds;
};

/** Reads what `to_bytes` in `shapes.rs` packed. */
export function unpackShapes(bytes: Uint8Array): Shapes {
  const buffer = bytes.slice().buffer;
  const size = new DataView(buffer).getUint32(0, true);
  const { bounds: [left, bottom, right, top], looks, sizes, ...rest } = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, size)));
  const [paths, coords, steps] = sizes as number[];
  const start = 4 + size;
  return {
    ...rest,
    bounds: { left, bottom, right, top },
    looks: (looks as PackedLook[]).map(([r, g, b, contrast, opacity, millimeters]) => ({ rgb: [r, g, b], contrast: contrast === 1, opacity, millimeters })),
    paths: new Uint32Array(buffer, start, paths),
    coords: new Float32Array(buffer, start + paths * 4, coords),
    steps: new Uint8Array(buffer, start + (paths + coords) * 4, steps),
  };
}

export type Pen = { move: (x: number, y: number) => void; line: (x: number, y: number) => void; curve: (a: number, b: number, c: number, d: number, x: number, y: number) => void; close: () => void };

/** Goes through all paths in the order they are painted. `start` gives the pen for a path. */
export function tracePaths({ paths, steps, coords }: Shapes, start: (paint: number, look: number) => Pen) {
  let step = 0;
  let at = 0;
  for (let path = 0; path < paths.length; path += 3) {
    const pen = start(paths[path], paths[path + 1]);
    for (const end = step + paths[path + 2]; step < end; step++) {
      switch (steps[step]) {
        case STEP.move: pen.move(coords[at], coords[at + 1]); at += 2; break;
        case STEP.line: pen.line(coords[at], coords[at + 1]); at += 2; break;
        case STEP.curve: pen.curve(coords[at], coords[at + 1], coords[at + 2], coords[at + 3], coords[at + 4], coords[at + 5]); at += 6; break;
        default: pen.close();
      }
    }
  }
}

const toShare = (value: number) => value / 255;

/** The color on white paper, from 0 to 1. */
export function inkOf({ rgb, contrast }: Look, paint: number, blackOnly: boolean): [number, number, number] {
  if (paint === PAINT.cover) return [1, 1, 1];
  const filled = paint === PAINT.area || paint === PAINT.mesh;
  // White lines are meant for a dark screen. Nobody could see them on paper.
  if (contrast || (!filled && rgb.every((value) => value > 250))) return [0, 0, 0];
  if (!blackOnly) return [toShare(rgb[0]), toShare(rgb[1]), toShare(rgb[2])];
  if (!filled) return [0, 0, 0];
  // Areas stay gray, or the lines on top of them would be lost.
  const gray = toShare(0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]);
  const light = 0.45 + gray * 0.5;
  return [light, light, light];
}
