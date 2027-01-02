import { STEP, type Bounds, type Shapes } from "./shapes.ts";

// Many drawings have all their pages side by side on one sheet. This finds them, so that each
// can be saved on its own.

/** A line along one of the axes: its place on the other axis, and where it starts and ends. */
type Straight = { at: number; from: number; to: number };

const size = ({ left, right, bottom, top }: Bounds) => ({ width: right - left, height: top - bottom });
export const longSide = (bounds: Bounds) => Math.max(size(bounds).width, size(bounds).height);

const MOST_LINES = 6000;

/** Goes through the pieces of each path: what follows one move until the next. */
function eachPiece({ paths, steps }: Shapes, seen: (piece: { path: number; step: number; steps: number; at: number; numbers: number }) => void) {
  let step = 0;
  let at = 0;
  for (let path = 0; path < paths.length; path += 3) {
    const end = step + paths[path + 2];
    let first = step;
    let start = at;
    for (; step < end; step++) {
      if (steps[step] === STEP.move && step > first) {
        seen({ path, step: first, steps: step - first, at: start, numbers: at - start });
        first = step;
        start = at;
      }
      at += steps[step] === STEP.curve ? 6 : steps[step] === STEP.close ? 0 : 2;
    }
    if (end > first) seen({ path, step: first, steps: end - first, at: start, numbers: at - start });
  }
}

function measure(shapes: Shapes) {
  const { coords, steps, bounds } = shapes;
  const whole = longSide(bounds);
  const reach = whole * 0.02;
  /** Left, bottom, right and top of each single line or shape. */
  const found = new Float32Array(shapes.steps.length * 4);
  let count = 0;
  const flat: Straight[] = [];
  const upright: Straight[] = [];
  const even = whole * 1e-5;
  eachPiece(shapes, ({ step, steps: length, at, numbers }) => {
    let left = Infinity, bottom = Infinity, right = -Infinity, top = -Infinity;
    for (let index = at; index < at + numbers; index += 2) {
      left = Math.min(left, coords[index]);
      right = Math.max(right, coords[index]);
      bottom = Math.min(bottom, coords[index + 1]);
      top = Math.max(top, coords[index + 1]);
    }
    // Endless lines belong to no page.
    if (left < bounds.left - reach || right > bounds.right + reach || bottom < bounds.bottom - reach || top > bounds.top + reach) return;
    found.set([left, bottom, right, top], count * 4);
    count++;
    if (right - left < whole * 0.02 && top - bottom < whole * 0.02) return;
    let x = coords[at], y = coords[at + 1], index = at + 2;
    const line = (nextX: number, nextY: number) => {
      if (Math.abs(nextY - y) < even && Math.abs(nextX - x) > whole * 0.02) flat.push({ at: y, from: Math.min(x, nextX), to: Math.max(x, nextX) });
      if (Math.abs(nextX - x) < even && Math.abs(nextY - y) > whole * 0.02) upright.push({ at: x, from: Math.min(y, nextY), to: Math.max(y, nextY) });
      x = nextX;
      y = nextY;
    };
    for (let now = step + 1; now < step + length; now++) {
      if (steps[now] === STEP.line) { line(coords[index], coords[index + 1]); index += 2; }
      else if (steps[now] === STEP.curve) { x = coords[index + 4]; y = coords[index + 5]; index += 6; }
      else if (steps[now] === STEP.close) line(coords[at], coords[at + 1]);
    }
  });
  const longest = (lines: Straight[]) => lines.sort((a, b) => b.to - b.from - (a.to - a.from)).slice(0, MOST_LINES);
  return { boxes: { boxes: found, count }, flat: longest(flat), upright: longest(upright) };
}

const inside = (x: number, y: number, { left, right, bottom, top }: Bounds) => x >= left && x <= right && y >= bottom && y <= top;
const alike = (a: number, b: number, share: number) => Math.abs(a - b) <= Math.max(a, b) * share;
/** Between a square and a long plan. */
const looksLikePaper = (bounds: Bounds) => {
  const { width, height } = size(bounds);
  const ratio = Math.max(width, height) / Math.min(width, height);
  return ratio > 1.1 && ratio < 2.6;
};

/** Frames around the pages: the same rectangle again and again, with nearly everything in them. */
function framesOf({ boxes: { boxes, count }, flat, upright }: ReturnType<typeof measure>, bounds: Bounds): Bounds[] {
  const whole = longSide(bounds);
  const near = whole * 5e-4;
  const columns = new Map<number, Straight[]>();
  for (const line of upright) {
    const key = Math.round(line.at / near);
    columns.set(key, [...(columns.get(key) ?? []), line]);
  }
  const hasSide = (x: number, bottom: number, top: number) => [-1, 0, 1].some((step) => columns.get(Math.round(x / near) + step)?.some((line) => line.from <= bottom + near * 2 && line.to >= top - near * 2));
  const rows = new Map<string, Straight[]>();
  for (const line of flat) {
    const key = `${Math.round(line.from / near / 2)} ${Math.round(line.to / near / 2)}`;
    rows.set(key, [...(rows.get(key) ?? []), line]);
  }
  const frames: Bounds[] = [];
  for (const lines of rows.values()) {
    if (lines.length < 2 || lines.length > 60) continue;
    lines.sort((a, b) => a.at - b.at);
    for (const [index, low] of lines.entries()) {
      // The largest frame that stands on this line.
      for (const high of lines.slice(index + 1).reverse()) {
        const frame = { left: low.from, right: low.to, bottom: low.at, top: high.at };
        if (looksLikePaper(frame) && hasSide(low.from, low.at, high.at) && hasSide(low.to, low.at, high.at)) { frames.push(frame); break; }
      }
    }
  }
  frames.sort((a, b) => longSide(b) - longSide(a));
  const total = size(bounds).width * size(bounds).height;
  const tried = new Set<Bounds>();
  for (const first of frames) {
    if (tried.has(first)) continue;
    const group: Bounds[] = [];
    for (const frame of frames) {
      const same = alike(size(first).width, size(frame).width, 0.03) && alike(size(first).height, size(frame).height, 0.03);
      if (!same) continue;
      tried.add(frame);
      const apart = group.every((other) => frame.left >= other.right - near * 4 || frame.right <= other.left + near * 4 || frame.bottom >= other.top - near * 4 || frame.top <= other.bottom + near * 4);
      if (apart) group.push(frame);
    }
    if (group.length < 2 || group.length > 200) continue;
    if (group.length * size(first).width * size(first).height < total * 0.5) continue;
    const held = new Array<number>(group.length).fill(0);
    let all = 0;
    for (let index = 0; index < count * 4; index += 4) {
      const home = group.findIndex((frame) => inside((boxes[index] + boxes[index + 2]) / 2, (boxes[index + 1] + boxes[index + 3]) / 2, frame));
      if (home >= 0) { held[home]++; all++; }
    }
    // The cells of a table are the same size too, but there is little in them.
    if (all >= count * 0.8 && held.filter((number) => number >= FEWEST).length >= group.length * 0.7) return group;
  }
  return [];
}

const CELLS = 1600;

type Group = Bounds & { pieces: number };

/** What stands between the lines of a frame belongs to it, even when it touches none of them. */
function joinOverlapping(groups: Group[]) {
  let rest = groups;
  // Joining makes groups larger, so they can reach others that were passed already.
  for (let before = Infinity; rest.length < before;) {
    before = rest.length;
    const kept: Group[] = [];
    for (const group of [...rest].sort((a, b) => longSide(b) - longSide(a))) {
      const home = kept.find((other) => group.left < other.right && group.right > other.left && group.bottom < other.top && group.top > other.bottom);
      if (!home) { kept.push({ ...group }); continue; }
      home.left = Math.min(home.left, group.left);
      home.bottom = Math.min(home.bottom, group.bottom);
      home.right = Math.max(home.right, group.right);
      home.top = Math.max(home.top, group.top);
      home.pieces += group.pieces;
    }
    rest = kept;
  }
  return rest;
}

/** Fewer lines and shapes than this are no page. */
const FEWEST = 12;

/** Pages without a whole frame: groups of about the same size, with room between them. */
function groupsOf({ boxes: { boxes, count }, flat, upright }: ReturnType<typeof measure>, bounds: Bounds): Bounds[] {
  const cell = longSide(bounds) / CELLS;
  const wide = Math.ceil(size(bounds).width / cell) + 3;
  const high = Math.ceil(size(bounds).height / cell) + 3;
  for (const gap of [4, 8, 16]) {
    // Each box is marked at its corners. Adding up from the corner then fills all of them at once.
    const grid = new Int32Array(wide * high);
    const column = (x: number) => Math.min(wide - 2, Math.max(0, Math.floor((x - bounds.left) / cell) + 1));
    const row = (y: number) => Math.min(high - 2, Math.max(0, Math.floor((y - bounds.bottom) / cell) + 1));
    for (let index = 0; index < count * 4; index += 4) {
      const a = column(boxes[index] - (gap / 2) * cell), b = row(boxes[index + 1] - (gap / 2) * cell);
      const c = column(boxes[index + 2] + (gap / 2) * cell) + 1, d = row(boxes[index + 3] + (gap / 2) * cell) + 1;
      grid[b * wide + a]++;
      grid[b * wide + c]--;
      grid[d * wide + a]--;
      grid[d * wide + c]++;
    }
    for (let y = 0; y < high; y++) for (let x = 1; x < wide; x++) grid[y * wide + x] += grid[y * wide + x - 1];
    for (let y = 1; y < high; y++) for (let x = 0; x < wide; x++) grid[y * wide + x] += grid[(y - 1) * wide + x];

    const group = new Int32Array(wide * high);
    let groups = 0;
    const open: number[] = [];
    for (let start = 0; start < grid.length; start++) {
      if (grid[start] <= 0 || group[start]) continue;
      group[start] = ++groups;
      open.push(start);
      while (open.length) {
        const place = open.pop()!;
        const x = place % wide;
        for (const next of [x > 0 ? place - 1 : -1, x < wide - 1 ? place + 1 : -1, place - wide, place + wide]) {
          if (next >= 0 && next < grid.length && grid[next] > 0 && !group[next]) { group[next] = groups; open.push(next); }
        }
      }
    }
    if (groups < 2) return [];
    const found = Array.from({ length: groups }, () => ({ left: Infinity, bottom: Infinity, right: -Infinity, top: -Infinity, pieces: 0 }));
    for (let index = 0; index < count * 4; index += 4) {
      const home = found[group[row((boxes[index + 1] + boxes[index + 3]) / 2) * wide + column((boxes[index] + boxes[index + 2]) / 2)] - 1];
      if (!home) continue;
      home.pieces++;
      home.left = Math.min(home.left, boxes[index]);
      home.bottom = Math.min(home.bottom, boxes[index + 1]);
      home.right = Math.max(home.right, boxes[index + 2]);
      home.top = Math.max(home.top, boxes[index + 3]);
    }
    const joined = joinOverlapping(found.filter((entry) => entry.pieces > 0));
    if (joined.length < 2) return [];
    const largest = Math.max(...joined.map(longSide));
    const pages = joined.filter((entry) => longSide(entry) > largest * 0.3);
    const middle = [...pages].sort((a, b) => longSide(a) - longSide(b))[Math.floor(pages.length / 2)];
    // Two long lines along the edges: the remains of a frame, or the side of a title block.
    const edged = (page: Bounds) => {
      const { width, height } = size(page);
      const edge = (lines: Straight[], at: number, deep: number, from: number, to: number) =>
        lines.some((line) => Math.abs(line.at - at) < deep * 0.12 && line.from > from - cell * 2 && line.to < to + cell * 2 && line.to - line.from > (to - from) * 0.6);
      return [
        edge(flat, page.top, height, page.left, page.right), edge(flat, page.bottom, height, page.left, page.right),
        edge(upright, page.left, width, page.bottom, page.top), edge(upright, page.right, width, page.bottom, page.top),
      ].filter(Boolean).length >= 2;
    };
    const good = pages.filter((page) => page.pieces >= FEWEST && looksLikePaper(page) && edged(page) && alike(size(page).width, size(middle).width, 0.15) && alike(size(page).height, size(middle).height, 0.15));
    if (pages.length >= 2 && pages.length <= 200 && good.length >= 2 && good.length >= pages.length * 0.7) {
      // Small things that stand alone, such as a note, go to the nearest page.
      for (const stray of joined.filter((entry) => !pages.includes(entry))) {
        const away = (page: Bounds) => Math.hypot(Math.max(0, page.left - stray.right, stray.left - page.right), Math.max(0, page.bottom - stray.top, stray.bottom - page.top));
        const home = pages.reduce((best, page) => (away(page) < away(best) ? page : best));
        if (away(home) > longSide(home) * 0.1) continue;
        home.left = Math.min(home.left, stray.left);
        home.bottom = Math.min(home.bottom, stray.bottom);
        home.right = Math.max(home.right, stray.right);
        home.top = Math.max(home.top, stray.top);
      }
      return pages.map(({ left, right, bottom, top }) => ({ left, right, bottom, top }));
    }
  }
  return [];
}

/** In the order people read: from the top, and from left to right. */
function inOrder(pages: Bounds[]) {
  const rows: Bounds[][] = [];
  for (const page of [...pages].sort((a, b) => b.top + b.bottom - a.top - a.bottom)) {
    const row = rows.at(-1);
    const middle = (page.top + page.bottom) / 2;
    if (row && middle > row[0].bottom && middle < row[0].top) row.push(page);
    else rows.push([page]);
  }
  return rows.flatMap((row) => row.sort((a, b) => a.left - b.left));
}

/** The pages that stand side by side in one view. Empty when it is just one drawing. */
export function findPages(shapes: Shapes): Bounds[] {
  if (shapes.empty || longSide(shapes.bounds) <= 0) return [];
  const measured = measure(shapes);
  const groups = groupsOf(measured, shapes.bounds);
  return inOrder(groups.length ? groups : framesOf(measured, shapes.bounds));
}

/** Only what is on one page. Nothing of the other pages gets into the file. */
export function cutPage(shapes: Shapes, page: Bounds): Shapes {
  // Lines on the edge are half outside, and numbers are rounded.
  const edge = longSide(page) * 0.002;
  const clip = { left: page.left - edge, right: page.right + edge, bottom: page.bottom - edge, top: page.top + edge };
  const paths: number[] = [];
  const { coords, steps } = shapes;
  const keptSteps = new Uint8Array(steps.length);
  const keptCoords = new Float32Array(coords.length);
  let step = 0;
  let at = 0;
  const touches = (from: number, numbers: number) => {
    let left = Infinity, bottom = Infinity, right = -Infinity, top = -Infinity;
    for (let index = from; index < from + numbers; index += 2) {
      left = Math.min(left, coords[index]);
      right = Math.max(right, coords[index]);
      bottom = Math.min(bottom, coords[index + 1]);
      top = Math.max(top, coords[index + 1]);
    }
    return left < clip.right && right > clip.left && bottom < clip.top && top > clip.bottom;
  };
  let last = -1;
  eachPiece(shapes, (piece) => {
    if (!touches(piece.at, piece.numbers)) return;
    if (piece.path !== last) {
      paths.push(shapes.paths[piece.path], shapes.paths[piece.path + 1], 0);
      last = piece.path;
    }
    paths[paths.length - 1] += piece.steps;
    keptSteps.set(steps.subarray(piece.step, piece.step + piece.steps), step);
    keptCoords.set(coords.subarray(piece.at, piece.at + piece.numbers), at);
    step += piece.steps;
    at += piece.numbers;
  });
  return { ...shapes, bounds: page, clip, paths: new Uint32Array(paths), steps: keptSteps.slice(0, step), coords: keptCoords.slice(0, at) };
}
