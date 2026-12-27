type Pixels = { data: Uint8ClampedArray; width: number; height: number };

/** The most common color along the edges of a picture. */
export function edgeColor({ data, width, height }: Pixels): [number, number, number] {
  const seen = new Map<number, { count: number; sum: [number, number, number] }>();
  const look = (x: number, y: number) => {
    const at = (y * width + x) * 4;
    if (data[at + 3] < 128) return;
    const [r, g, b] = [data[at], data[at + 1], data[at + 2]];
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const entry = seen.get(key) ?? { count: 0, sum: [0, 0, 0] };
    entry.count++;
    [r, g, b].forEach((value, index) => { entry.sum[index] += value; });
    seen.set(key, entry);
  };
  for (let x = 0; x < width; x++) [0, height - 1].forEach((y) => look(x, y));
  for (let y = 0; y < height; y++) [0, width - 1].forEach((x) => look(x, y));
  const [most] = [...seen.values()].sort((a, b) => b.count - a.count);
  return most ? (most.sum.map((value) => Math.round(value / most.count)) as [number, number, number]) : [255, 255, 255];
}

/**
 * Makes a plain background see-through. It starts at the edges and goes on while the color stays close to `color`.
 * `reach` is how far a color may be off, from 0 to 100. `inside` also clears places that the edges can't reach.
 */
export function clearBackground({ data, width, height }: Pixels, color: [number, number, number], reach: number, inside: boolean) {
  const limit = (reach / 100) * 220 + 4;
  /** Beyond the limit, colors fade in over this distance, so edges stay soft. */
  const soft = 24;
  const [r, g, b] = color;
  const distance = (pixel: number) => {
    const at = pixel * 4;
    if (data[at + 3] === 0) return 0;
    return Math.hypot(data[at] - r, data[at + 1] - g, data[at + 2] - b);
  };
  const total = width * height;
  const cleared = new Uint8Array(total);
  const queue: number[] = [];
  const visit = (pixel: number) => {
    if (cleared[pixel] || distance(pixel) > limit) return;
    cleared[pixel] = 1;
    queue.push(pixel);
  };
  if (inside) for (let pixel = 0; pixel < total; pixel++) visit(pixel);
  else {
    for (let x = 0; x < width; x++) [x, total - width + x].forEach(visit);
    for (let y = 0; y < height; y++) [y * width, (y + 1) * width - 1].forEach(visit);
    while (queue.length) {
      const pixel = queue.pop()!;
      const x = pixel % width;
      if (x > 0) visit(pixel - 1);
      if (x < width - 1) visit(pixel + 1);
      if (pixel >= width) visit(pixel - width);
      if (pixel < total - width) visit(pixel + width);
    }
  }
  for (let pixel = 0; pixel < total; pixel++) {
    const at = pixel * 4;
    if (cleared[pixel]) {
      data[at + 3] = 0;
      continue;
    }
    const x = pixel % width;
    const touches = (x > 0 && cleared[pixel - 1]) || (x < width - 1 && cleared[pixel + 1])
      || (pixel >= width && cleared[pixel - width]) || (pixel < total - width && cleared[pixel + width]);
    if (!touches) continue;
    // Pixels on the edge are a mix of both. The background's share is taken out of them.
    const share = Math.min(1, Math.max(0.15, (distance(pixel) - limit) / soft));
    if (share === 1) continue;
    [r, g, b].forEach((value, channel) => {
      data[at + channel] = Math.min(255, Math.max(0, (data[at + channel] - value * (1 - share)) / share));
    });
    data[at + 3] = Math.round(data[at + 3] * share);
  }
  return cleared.reduce((sum, value) => sum + value, 0) / total;
}
