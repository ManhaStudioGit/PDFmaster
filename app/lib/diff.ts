/** A place where two lists differ: what is gone from the first, and what came instead in the second. Ends are not included. */
export type Change = { removed: [from: number, to: number]; added: [from: number, to: number] };

/** Beyond this many differences, looking for the smallest set takes too long. */
const MOST = 2500;

/** Pairs of equal items, in order, by the method of Myers. Null when the lists are too different. */
function matches(a: string[], b: string[]): [number, number][] | null {
  const max = Math.min(a.length + b.length, MOST);
  const reach = new Int32Array(max * 2 + 3);
  const steps: Int32Array[] = [];
  const middle = max + 1;
  for (let d = 0; d <= max; d++) {
    // Only the part that this step can use is remembered.
    steps.push(reach.slice(middle - d - 1, middle + d + 2));
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && reach[middle + k - 1] < reach[middle + k + 1]) ? reach[middle + k + 1] : reach[middle + k - 1] + 1;
      while (x < a.length && x - k < b.length && a[x] === b[x - k]) x++;
      reach[middle + k] = x;
      if (x < a.length || x - k < b.length) continue;

      const pairs: [number, number][] = [];
      let [px, py] = [a.length, b.length];
      for (let back = d; back >= 0; back--) {
        const known = steps[back];
        const at = (diagonal: number) => known[diagonal + back + 1];
        const diagonal = px - py;
        const from = diagonal === -back || (diagonal !== back && at(diagonal - 1) < at(diagonal + 1)) ? diagonal + 1 : diagonal - 1;
        const startX = back === 0 ? 0 : at(from);
        const startY = startX - (back === 0 ? 0 : from);
        while (px > startX && py > startY && a[px - 1] === b[py - 1]) pairs.push([--px, --py]);
        [px, py] = [startX, startY];
      }
      return pairs.reverse();
    }
  }
  return null;
}

/** Where two lists differ. */
export function diffLists(a: string[], b: string[]): Change[] {
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let end = 0;
  while (end < a.length - start && end < b.length - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
  const inner = matches(a.slice(start, a.length - end), b.slice(start, b.length - end)) ?? [];
  const changes: Change[] = [];
  let [x, y] = [start, start];
  for (const [i, j] of [...inner.map(([i, j]) => [i + start, j + start]), [a.length - end, b.length - end]]) {
    if (i > x || j > y) changes.push({ removed: [x, i], added: [y, j] });
    [x, y] = [i + 1, j + 1];
  }
  return changes;
}

/**
 * Where two texts differ, word by word. `lines` are the words of each line or paragraph.
 * Whole lines are compared first, which keeps long documents fast.
 */
export function diffWords(before: string[][], after: string[][]): Change[] {
  const startsOf = (lines: string[][]) => {
    const starts = [0];
    lines.forEach((line) => starts.push(starts[starts.length - 1] + line.length));
    return starts;
  };
  const [startsA, startsB] = [startsOf(before), startsOf(after)];
  const joined = (lines: string[][]) => lines.map((line) => line.join(" "));
  const found = diffLists(joined(before), joined(after)).flatMap(({ removed, added }) => {
    const words = diffLists(before.slice(...removed).flat(), after.slice(...added).flat());
    const [a, b] = [startsA[removed[0]], startsB[added[0]]];
    return words.map((change): Change => ({
      removed: [change.removed[0] + a, change.removed[1] + a], added: [change.added[0] + b, change.added[1] + b],
    }));
  });
  // One equal word between two changes, such as "the", reads better as one change.
  const joinedUp: Change[] = [];
  for (const change of found) {
    const last = joinedUp.at(-1);
    const gap = last ? change.removed[0] - last.removed[1] : Infinity;
    if (last && gap <= 1 && gap === change.added[0] - last.added[1]) {
      last.removed[1] = change.removed[1];
      last.added[1] = change.added[1];
    } else joinedUp.push(change);
  }
  return joinedUp;
}
