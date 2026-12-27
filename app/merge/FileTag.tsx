import { fileLetter } from "../lib/pageOrder";

const COLORS = ["#0c6266", "#b8400f", "#5b4b8a", "#1d4e89", "#8a3b5c"];
export const fileColor = (number: number) => COLORS[number % COLORS.length];

/** A letter and a color that tell the files apart. */
export default function FileTag({ number }: { number: number }) {
  return (
    <span className="grid h-5 min-w-5 flex-none place-items-center rounded-md px-1 text-[13px] font-bold text-white" style={{ background: fileColor(number) }}>
      {fileLetter(number)}
    </span>
  );
}
