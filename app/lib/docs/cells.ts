/** How a number in a sheet is shown. */
export type NumberLook = { kind: "general" | "number" | "percent" | "date" | "time" | "dateTime"; decimals: number; thousands: boolean; before: string; after: string };

const BUILT_IN: Record<number, string> = {
  1: "0", 2: "0.00", 3: "#,##0", 4: "#,##0.00", 9: "0%", 10: "0.00%", 14: "d/m/yyyy", 15: "d-mmm-yy", 16: "d-mmm", 17: "mmm-yy",
  18: "h:mm", 19: "h:mm:ss", 20: "h:mm", 21: "h:mm:ss", 22: "d/m/yyyy h:mm", 37: "#,##0", 38: "#,##0", 39: "#,##0.00", 40: "#,##0.00", 45: "mm:ss", 46: "h:mm:ss", 47: "mm:ss",
};

/** Reads the pattern Excel keeps, such as "$#,##0.00". */
export function readLook(id: number, custom?: string): NumberLook {
  const pattern = (custom ?? BUILT_IN[id] ?? "General").split(";")[0];
  // Words in quotes, colors and room for signs don't say what kind of number it is.
  const bare = pattern.replace(/"[^"]*"/g, "").replace(/\\./g, "").replace(/\[[^\]]*\]/g, "").replace(/_./g, "").replace(/\*./g, "");
  const look: NumberLook = { kind: "general", decimals: 0, thousands: false, before: "", after: "" };
  if (/general/i.test(bare) || bare.trim() === "" || bare === "@") return look;
  const hasDate = /[yd]/i.test(bare) || /mmm/i.test(bare);
  const hasTime = /[hs]/i.test(bare);
  if (hasDate || hasTime) return { ...look, kind: hasDate && hasTime ? "dateTime" : hasDate ? "date" : "time" };
  look.kind = bare.includes("%") ? "percent" : "number";
  look.decimals = /\.([0#?]+)/.exec(bare)?.[1].length ?? 0;
  look.thousands = /[#0],[#0]/.test(bare);
  const words = pattern.replace(/\[\$([^\-\]]*)[^\]]*\]/g, "$1").replace(/\[[^\]]*\]/g, "").replace(/_./g, "").replace(/\*./g, "").replace(/["\\]/g, "").replace("%", "");
  const digits = /[#0?][#0?,.]*/.exec(words);
  if (digits) {
    look.before = words.slice(0, digits.index).replace(/[()]/g, "").trimStart();
    look.after = words.slice(digits.index + digits[0].length).replace(/[()]/g, "").trimEnd();
  }
  return look;
}

const two = (value: number) => `${value}`.padStart(2, "0");

export function showNumber(value: number, look: NumberLook): string {
  const { kind, decimals, thousands, before, after } = look;
  if (kind === "general") return `${Number(value.toPrecision(11))}`;
  if (kind === "number" || kind === "percent") {
    const shown = Math.abs(kind === "percent" ? value * 100 : value)
      .toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: thousands });
    return `${value < 0 ? "-" : ""}${before}${shown}${kind === "percent" ? "%" : ""}${after}`;
  }
  // Excel counts days since the end of 1899.
  const date = new Date(Math.round((value - 25569) * 86400) * 1000);
  const day = `${date.getUTCFullYear()}-${two(date.getUTCMonth() + 1)}-${two(date.getUTCDate())}`;
  const time = `${two(date.getUTCHours())}:${two(date.getUTCMinutes())}`;
  return kind === "date" ? day : kind === "time" ? time : `${day} ${time}`;
}

/** "C12" is column 2, row 11, both counted from 0. */
export function cellPlace(name: string) {
  const [, letters, digits] = /^\$?([A-Z]+)\$?(\d+)$/i.exec(name) ?? [];
  if (!letters) return null;
  const column = [...letters.toUpperCase()].reduce((sum, letter) => sum * 26 + letter.charCodeAt(0) - 64, 0) - 1;
  return { column, row: Number(digits) - 1 };
}

export function columnName(index: number): string {
  return index < 26 ? String.fromCharCode(65 + index) : columnName(Math.floor(index / 26) - 1) + String.fromCharCode(65 + (index % 26));
}

/** Reads a table that is stored as text. The sign between the cells is found by itself. */
export function readCsv(text: string): string[][] {
  const firstLine = text.slice(0, text.indexOf("\n") < 0 ? undefined : text.indexOf("\n"));
  const separator = [",", ";", "\t", "|"].map((sign) => ({ sign, uses: firstLine.split(sign).length })).sort((a, b) => b.uses - a.uses)[0].sign;
  const rows: string[][] = [[]];
  let cell = "";
  let quoted = false;
  const source = text.replace(/^\ufeff/, "").replace(/\r\n?/g, "\n");
  for (let i = 0; i < source.length; i++) {
    const letter = source[i];
    if (quoted) {
      if (letter === '"' && source[i + 1] === '"') cell += source[++i];
      else if (letter === '"') quoted = false;
      else cell += letter;
    } else if (letter === '"' && cell === "") quoted = true;
    else if (letter === separator || letter === "\n") {
      rows[rows.length - 1].push(cell);
      cell = "";
      if (letter === "\n") rows.push([]);
    } else cell += letter;
  }
  rows[rows.length - 1].push(cell);
  return rows.filter((row, index) => index < rows.length - 1 || row.some(Boolean));
}
