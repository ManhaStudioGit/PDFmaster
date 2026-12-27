/** Moves the chosen items, as one group, to the place of `overId`. */
export function moveItems<T extends { id: string }>(items: T[], ids: string[], activeId: string, overId: string): T[] {
  const moving = new Set(ids);
  if (moving.has(overId)) return items;
  const place = landsAfter(items, activeId, overId) ? 1 : 0;
  const rest = items.filter((item) => !moving.has(item.id));
  const target = rest.findIndex((item) => item.id === overId) + place;
  return [...rest.slice(0, target), ...items.filter((item) => moving.has(item.id)), ...rest.slice(target)];
}

/** Moving forward lands after the item under the pointer, moving back lands before it. */
export function landsAfter(items: { id: string }[], activeId: string, overId: string) {
  return items.findIndex((item) => item.id === overId) > items.findIndex((item) => item.id === activeId);
}

export type Step = "start" | "earlier" | "later" | "end";

/** Moves the chosen items without dragging. */
export function stepItems<T extends { id: string }>(items: T[], ids: string[], step: Step): T[] {
  const moving = new Set(ids);
  const group = items.filter((item) => moving.has(item.id));
  const rest = items.filter((item) => !moving.has(item.id));
  const before = items.slice(0, items.findIndex((item) => moving.has(item.id))).length;
  const after = rest.length - items.slice(items.findLastIndex((item) => moving.has(item.id)) + 1).length;
  const target = { start: 0, earlier: Math.max(0, before - 1), later: Math.min(rest.length, after + 1), end: rest.length }[step];
  return [...rest.slice(0, target), ...group, ...rest.slice(target)];
}

/** For each page, whether a blank one goes before it so that its file starts on the front of a sheet. */
export function blanksBefore(fileOfPage: (string | number)[]): boolean[] {
  const started = new Set<string | number>();
  let total = 0;
  return fileOfPage.map((file) => {
    const blank = !started.has(file) && total % 2 === 1;
    started.add(file);
    total += blank ? 2 : 1;
    return blank;
  });
}

/** Files in the order in which their first page appears. */
export const fileOrder = (pages: { fileId: string }[]) => [...new Set(pages.map((page) => page.fileId))];

/** Moves all pages of one file next to another file, on the side the drag came from. */
export function moveFile<T extends { fileId: string }>(pages: T[], fileId: string, overId: string): T[] {
  if (fileId === overId) return pages;
  const order = fileOrder(pages);
  const forward = order.indexOf(overId) > order.indexOf(fileId);
  const rest = pages.filter((page) => page.fileId !== fileId);
  const target = forward
    ? rest.findLastIndex((page) => page.fileId === overId) + 1
    : rest.findIndex((page) => page.fileId === overId);
  return [...rest.slice(0, target), ...pages.filter((page) => page.fileId === fileId), ...rest.slice(target)];
}

/** Puts copies of the chosen items right after the last of them. */
export function copyItems<T extends { id: string }>(items: T[], ids: string[], copy: (item: T) => T): T[] {
  const chosen = items.filter((item) => ids.includes(item.id));
  const after = items.findLastIndex((item) => ids.includes(item.id)) + 1;
  return [...items.slice(0, after), ...chosen.map(copy), ...items.slice(after)];
}

/** Every id from one item to another, in list order. */
export function idsBetween(ids: string[], from: string, to: string) {
  const [start, end] = [ids.indexOf(from), ids.indexOf(to)].sort((a, b) => a - b);
  return start < 0 ? [to] : ids.slice(start, end + 1);
}

/** Writes page numbers the short way: 1, 2, 3, 6 becomes "1-3, 6". */
export function pageRanges(numbers: number[]) {
  const runs: [number, number][] = [];
  for (const number of numbers) {
    const last = runs.at(-1);
    if (last && last[1] === number - 1) last[1] = number;
    else runs.push([number, number]);
  }
  return runs.map(([from, to]) => (from === to ? `${from}` : `${from}-${to}`)).join(", ");
}

/** Reads "1-3, 6" as page numbers. Gives null when it isn't a list of pages of this file. */
export function parsePageRanges(text: string, last: number): number[] | null {
  const numbers = new Set<number>();
  for (const part of text.split(/[,;]/).map((item) => item.trim()).filter(Boolean)) {
    const match = /^(\d+)(?:\s*[-\u2013]\s*(\d+))?$/.exec(part);
    if (!match) return null;
    const [from, to] = [Number(match[1]), Number(match[2] ?? match[1])].sort((a, b) => a - b);
    if (from < 1 || to > last) return null;
    for (let number = from; number <= to; number++) numbers.add(number);
  }
  return [...numbers].sort((a, b) => a - b);
}

/** Puts a page of a file back next to the pages it came with. */
export function returnPage<T extends { fileId: string; index: number }>(pages: T[], page: T): T[] {
  const before = pages.findLastIndex((other) => other.fileId === page.fileId && other.index < page.index);
  const after = pages.findIndex((other) => other.fileId === page.fileId && other.index > page.index);
  const target = before >= 0 ? before + 1 : after >= 0 ? after : pages.length;
  return [...pages.slice(0, target), page, ...pages.slice(target)];
}

export const count = (total: number, word: string) => `${total} ${word}${total === 1 ? "" : "s"}`;

export function formatSize(bytes: number) {
  if (bytes < 1000) return `${bytes} B`;
  if (bytes < 1e6) return `${Math.round(bytes / 1000)} KB`;
  return `${(bytes / 1e6).toFixed(1)} MB`;
}

/** The name without whatever kind it ends with. */
export const withoutEnding = (name: string) => name.replace(/(?<=.)\.[^.\s]{1,8}$/, "");

export const withoutExtension = (name: string) => name.replace(/\.pdf$/i, "");

/** Makes a typed name safe to download on every system. */
export function safeFileName(typed: string, fallback: string, extension: string) {
  const name = withoutExtension(typed.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "").trim()).replace(/^\.+|\.+$/g, "").trim();
  return `${name || fallback}${extension}`;
}

export const pdfFileName = (typed: string, fallback: string) => safeFileName(typed, fallback, ".pdf");
