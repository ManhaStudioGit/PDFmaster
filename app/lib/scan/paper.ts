import type { Point } from "../pdf/geometry.ts";

export type Pixels = { data: Uint8ClampedArray; width: number; height: number };
/** Top left, top right, bottom right and bottom left, as shares of the picture. */
export type Corners = [Point, Point, Point, Point];

export const FULL: Corners = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
const lightOf = (data: Uint8ClampedArray, at: number) => data[at] * 0.3 + data[at + 1] * 0.59 + data[at + 2] * 0.11;

/** The brightness that best tells dark from light, by the method of Otsu. */
function middleLight(light: Float32Array) {
  const counts = new Uint32Array(256);
  let sum = 0;
  for (const value of light) {
    counts[Math.round(value)]++;
    sum += Math.round(value);
  }
  let [best, limit, below, belowSum] = [0, 128, 0, 0];
  for (let value = 0; value < 256; value++) {
    below += counts[value];
    belowSum += value * counts[value];
    const above = light.length - below;
    if (!below || !above) continue;
    const spread = below * above * (belowSum / below - (sum - belowSum) / above) ** 2;
    if (spread > best) [best, limit] = [spread, value];
  }
  return limit;
}

/** Looks for a light sheet on something darker. Gives the whole picture when there is no clear one. */
export function findPaper({ data, width, height }: Pixels): Corners {
  const light = Float32Array.from({ length: width * height }, (_, pixel) => lightOf(data, pixel * 4));
  const limit = middleLight(light);
  const seen = new Uint8Array(light.length);
  let largest: { size: number; corners: Point[] } = { size: 0, corners: [] };
  for (let start = 0; start < light.length; start++) {
    if (seen[start] || light[start] <= limit) continue;
    seen[start] = 1;
    const queue = [start];
    // The corners lie furthest along the two diagonals.
    const ends = [Infinity, -Infinity, -Infinity, Infinity];
    const corners: Point[] = Array(4).fill({ x: 0, y: 0 });
    let size = 0;
    while (queue.length) {
      const pixel = queue.pop()!;
      const x = pixel % width;
      const y = Math.floor(pixel / width);
      size++;
      if (x + y < ends[0]) [ends[0], corners[0]] = [x + y, { x, y }];
      if (x - y > ends[1]) [ends[1], corners[1]] = [x - y, { x: x + 1, y }];
      if (x + y > ends[2]) [ends[2], corners[2]] = [x + y, { x: x + 1, y: y + 1 }];
      if (x - y < ends[3]) [ends[3], corners[3]] = [x - y, { x, y: y + 1 }];
      for (const next of [x > 0 ? pixel - 1 : -1, x < width - 1 ? pixel + 1 : -1, pixel - width, pixel + width]) {
        if (next < 0 || next >= light.length || seen[next] || light[next] <= limit) continue;
        seen[next] = 1;
        queue.push(next);
      }
    }
    if (size > largest.size) largest = { size, corners };
  }
  const found = largest.corners.map(({ x, y }) => ({ x: x / width, y: y / height })) as Corners;
  // A sheet fills most of the shape between its corners. Something else that is bright does not.
  if (largest.size < light.length * 0.15) return FULL;
  const area = areaOf(found) * width * height;
  return area > 0 && largest.size / area > 0.75 ? found : FULL;
}

const areaOf = (corners: Corners) => Math.abs(corners.reduce((sum, { x, y }, index) => {
  const next = corners[(index + 1) % 4];
  return sum + x * next.y - next.x * y;
}, 0)) / 2;

/** Moves the corners in a little, so nothing of the table shows at the edges. */
export function insideOf(corners: Corners, share = 0.006): Corners {
  if (corners === FULL) return corners;
  const middle = { x: corners.reduce((sum, { x }) => sum + x / 4, 0), y: corners.reduce((sum, { y }) => sum + y / 4, 0) };
  return corners.map(({ x, y }) => ({ x: x + (middle.x - x) * share, y: y + (middle.y - y) * share })) as Corners;
}

/**
 * How large the sheet is when it lies flat, in pixels. A photo from the side makes it look shorter than it is,
 * so a sheet that is close to the shape of `paper` (long side by short side) gets exactly that shape.
 */
export function flatSize(corners: Corners, { width, height }: { width: number; height: number }, paper?: number, longest = 2400) {
  const side = (a: Point, b: Point) => Math.hypot((a.x - b.x) * width, (a.y - b.y) * height);
  const [a, b, c, d] = corners;
  let across = Math.max(side(a, b), side(d, c), 1);
  let down = Math.max(side(b, c), side(a, d), 1);
  const off = (Math.max(across, down) / Math.min(across, down)) / (paper ?? 1);
  if (paper && corners !== FULL && off > 0.78 && off < 1.28) {
    if (down >= across) down = across * paper;
    else across = down * paper;
  }
  const scale = Math.min(1, longest / Math.max(across, down));
  return { width: Math.max(1, Math.round(across * scale)), height: Math.max(1, Math.round(down * scale)) };
}

/** Turns a slanted sheet into a flat page, as if it had been photographed from right above. */
export function straighten(source: Pixels, corners: Corners, size: { width: number; height: number }): Pixels {
  const [p0, p1, p2, p3] = corners.map(({ x, y }) => ({ x: x * source.width, y: y * source.height }));
  // The numbers of the map from the flat page (0 to 1) to the photo.
  const [dx1, dx2, dx3] = [p1.x - p2.x, p3.x - p2.x, p0.x - p1.x + p2.x - p3.x];
  const [dy1, dy2, dy3] = [p1.y - p2.y, p3.y - p2.y, p0.y - p1.y + p2.y - p3.y];
  const base = dx1 * dy2 - dx2 * dy1 || 1e-9;
  const g = (dx3 * dy2 - dx2 * dy3) / base;
  const h = (dx1 * dy3 - dx3 * dy1) / base;
  const [a, b] = [p1.x - p0.x + g * p1.x, p3.x - p0.x + h * p3.x];
  const [d, e] = [p1.y - p0.y + g * p1.y, p3.y - p0.y + h * p3.y];

  const data = new Uint8ClampedArray(size.width * size.height * 4);
  const [maxX, maxY] = [source.width - 1, source.height - 1];
  for (let y = 0; y < size.height; y++) {
    const v = (y + 0.5) / size.height;
    for (let x = 0; x < size.width; x++) {
      const u = (x + 0.5) / size.width;
      const depth = g * u + h * v + 1;
      const sx = Math.min(maxX, Math.max(0, (a * u + b * v + p0.x) / depth - 0.5));
      const sy = Math.min(maxY, Math.max(0, (d * u + e * v + p0.y) / depth - 0.5));
      const [left, top] = [Math.floor(sx), Math.floor(sy)];
      const [fx, fy] = [sx - left, sy - top];
      const at = (top * source.width + left) * 4;
      const right = left < maxX ? 4 : 0;
      const below = top < maxY ? source.width * 4 : 0;
      const to = (y * size.width + x) * 4;
      for (let channel = 0; channel < 3; channel++) {
        const from = at + channel;
        const upper = source.data[from] * (1 - fx) + source.data[from + right] * fx;
        const lower = source.data[from + below] * (1 - fx) + source.data[from + below + right] * fx;
        data[to + channel] = upper * (1 - fy) + lower * fy;
      }
      data[to + 3] = 255;
    }
  }
  return { data, ...size };
}

export type Look = "photo" | "clean" | "gray" | "ink";

/** Takes shadows off the paper, so it is white all over and the ink stands out. Changes `pixels`. */
export function cleanPaper(pixels: Pixels, look: Look) {
  if (look === "photo") return;
  const { data, width, height } = pixels;
  // The paper is the light part of each small area.
  const cell = Math.max(8, Math.round(Math.max(width, height) / 40));
  const [columns, rows] = [Math.ceil(width / cell), Math.ceil(height / cell)];
  const paper = new Float32Array(columns * rows);
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const lights: number[] = [];
      for (let y = row * cell; y < Math.min(height, (row + 1) * cell); y += 2) {
        for (let x = column * cell; x < Math.min(width, (column + 1) * cell); x += 2) lights.push(lightOf(data, (y * width + x) * 4));
      }
      lights.sort((one, two) => one - two);
      paper[row * columns + column] = Math.max(60, lights[Math.floor(lights.length * 0.85)]);
    }
  }
  // An area full of ink or a picture takes its paper from the lighter areas around it.
  const smooth = paper.map((_, index) => {
    const [column, row] = [index % columns, Math.floor(index / columns)];
    let most = 0;
    for (let y = Math.max(0, row - 1); y <= Math.min(rows - 1, row + 1); y++) {
      for (let x = Math.max(0, column - 1); x <= Math.min(columns - 1, column + 1); x++) most = Math.max(most, paper[y * columns + x]);
    }
    return most;
  });
  for (let y = 0; y < height; y++) {
    const gridY = Math.min(rows - 1, Math.max(0, y / cell - 0.5));
    const top = Math.floor(gridY);
    const lower = Math.min(rows - 1, top + 1);
    for (let x = 0; x < width; x++) {
      const gridX = Math.min(columns - 1, Math.max(0, x / cell - 0.5));
      const left = Math.floor(gridX);
      const right = Math.min(columns - 1, left + 1);
      const [fx, fy] = [gridX - left, gridY - top];
      const white = (smooth[top * columns + left] * (1 - fx) + smooth[top * columns + right] * fx) * (1 - fy)
        + (smooth[lower * columns + left] * (1 - fx) + smooth[lower * columns + right] * fx) * fy;
      const at = (y * width + x) * 4;
      const light = lightOf(data, at) / white;
      if (look === "ink") data[at] = data[at + 1] = data[at + 2] = light > 0.72 ? 255 : 0;
      else {
        for (let channel = 0; channel < 3; channel++) {
          const value = look === "gray" ? light : data[at + channel] / white;
          // Nearly white becomes white, and dark gets a little darker.
          data[at + channel] = Math.min(1, Math.max(0, (value - 0.12) / 0.78)) * 255;
        }
      }
    }
  }
}
