/** How many files each tool saved on each day, such as { "2026-12-27": { "/merge": 3 } }. It never holds file names. */
export type Activity = Record<string, Record<string, number>>;

/** Older days are forgotten. */
const KEEP_DAYS = 400;
const twoDigits = (value: number) => `${value}`.padStart(2, "0");

/** The day where the person is, not in London. */
export const dayKey = (date: Date) => `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
/** Noon, so summer time can't move it to another day. */
export const dateOf = (day: string) => new Date(`${day}T12:00:00`);

function daysBefore(day: string, days: number) {
  const date = dateOf(day);
  date.setDate(date.getDate() - days);
  return dayKey(date);
}

export function addUse(activity: Activity, today: string, tool: string): Activity {
  const oldest = daysBefore(today, KEEP_DAYS);
  const kept = Object.fromEntries(Object.entries(activity).filter(([day]) => day >= oldest));
  return { ...kept, [today]: { ...kept[today], [tool]: (kept[today]?.[tool] ?? 0) + 1 } };
}

const sum = (tools: Record<string, number> = {}) => Object.values(tools).reduce((total, uses) => total + uses, 0);
type Count = { key: string; total: number };

/** The last days, the newest at the end. Days without use are 0. */
export const lastDays = (activity: Activity, today: string, days: number): Count[] =>
  Array.from({ length: days }, (_, index) => {
    const key = daysBefore(today, days - 1 - index);
    return { key, total: sum(activity[key]) };
  });

/** The last months, such as "2026-12", the newest at the end. */
export function lastMonths(activity: Activity, today: string, months: number): Count[] {
  const [year, month] = today.split("-").map(Number);
  return Array.from({ length: months }, (_, index) => {
    const key = dayKey(new Date(year, month - months + index, 1)).slice(0, 7);
    return { key, total: Object.entries(activity).reduce((total, [day, tools]) => total + (day.startsWith(key) ? sum(tools) : 0), 0) };
  });
}

/** Every tool that was used, the most used first. */
export function usesByTool(activity: Activity) {
  const tools = new Map<string, { href: string; total: number; last: string }>();
  for (const [day, uses] of Object.entries(activity)) {
    for (const [href, total] of Object.entries(uses)) {
      const before = tools.get(href);
      tools.set(href, { href, total: (before?.total ?? 0) + total, last: before && before.last > day ? before.last : day });
    }
  }
  return [...tools.values()].sort((a, b) => b.total - a.total || b.last.localeCompare(a.last));
}

/** A table that opens in Excel. */
export function activityTable(activity: Activity, nameOf: (href: string) => string) {
  const rows = Object.entries(activity).sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([day, uses]) => Object.entries(uses).map(([href, total]) => `${day},"${nameOf(href)}",${total}`));
  return ["Day,Tool,Files saved", ...rows].join("\r\n");
}
