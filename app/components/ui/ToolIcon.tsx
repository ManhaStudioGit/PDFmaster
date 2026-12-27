export type ToolIconName =
  | "merge"
  | "split"
  | "rotate"
  | "numbers"
  | "compress"
  | "redact"
  | "protect"
  | "jpg"
  | "images"
  | "word"
  | "edit"
  | "sign"
  | "watermark";

const BRAND = "var(--ui-brand)";
const TINT = "var(--ui-tint)";
const MARK = "var(--ui-mark)";
const SURFACE = "var(--ui-surface)";

/** Each icon is a folded sheet in the brand color, plus what the tool does to it in the mark color. */
const DRAWINGS: Record<ToolIconName, React.ReactNode> = {
  merge: (
    <>
      <path d="M4 9H17V33H4Z" fill={SURFACE} stroke={BRAND} />
      <path d="M14 5H29L37 13V37H14Z" fill={TINT} stroke={BRAND} />
      <path d="M29 5V13H37" fill={SURFACE} stroke={BRAND} />
      <path d="M21 25H30M25.5 20.5V29.5" stroke={MARK} strokeWidth="2.6" fill="none" />
    </>
  ),
  split: (
    <>
      <path d="M9 5H24L32 13V37H9Z" fill={TINT} stroke={BRAND} />
      <path d="M24 5V13H32" fill={SURFACE} stroke={BRAND} />
      <path d="M3 24H38" stroke={MARK} strokeWidth="2.6" fill="none" strokeDasharray="4 4" />
    </>
  ),
  rotate: (
    <>
      <path d="M9 5H24L32 13V37H9Z" fill={TINT} stroke={BRAND} />
      <path d="M24 5V13H32" fill={SURFACE} stroke={BRAND} />
      <path d="M15 25a6 6 0 1 0 2-5M16 16v5h5" stroke={MARK} strokeWidth="2.6" fill="none" />
    </>
  ),
  numbers: (
    <>
      <path d="M9 5H24L32 13V37H9Z" fill={TINT} stroke={BRAND} />
      <path d="M24 5V13H32" fill={SURFACE} stroke={BRAND} />
      <path d="M14 14H20M14 19H27M14 24H27" stroke={BRAND} fill="none" />
      <circle cx="28" cy="34" r="7" fill={MARK} />
      <path d="M26.5 32.5L28.5 31V37" stroke={SURFACE} fill="none" />
    </>
  ),
  compress: (
    <>
      <path d="M9 5H24L32 13V37H9Z" fill={TINT} stroke={BRAND} />
      <path d="M24 5V13H32" fill={SURFACE} stroke={BRAND} />
      <path d="M20.5 14V21M17 18L20.5 21.5L24 18M20.5 34V27M17 30L20.5 26.5L24 30" stroke={MARK} strokeWidth="2.6" fill="none" />
    </>
  ),
  redact: (
    <>
      <path d="M9 5H24L32 13V37H9Z" fill={TINT} stroke={BRAND} />
      <path d="M24 5V13H32" fill={SURFACE} stroke={BRAND} />
      <path d="M14 18H27M14 30H22" stroke={BRAND} fill="none" />
      <path d="M13 21.5H36V27H13Z" fill={MARK} />
    </>
  ),
  protect: (
    <>
      <path d="M9 5H24L32 13V37H9Z" fill={TINT} stroke={BRAND} />
      <path d="M24 5V13H32" fill={SURFACE} stroke={BRAND} />
      <path d="M14 23H27V32H14Z" fill={MARK} />
      <path d="M17 23V20a3.5 3.5 0 0 1 7 0V23" stroke={MARK} strokeWidth="2.6" fill="none" />
    </>
  ),
  jpg: (
    <>
      <path d="M9 5H24L32 13V37H9Z" fill={TINT} stroke={BRAND} />
      <path d="M24 5V13H32" fill={SURFACE} stroke={BRAND} />
      <path d="M13 32L18 24L22 29L25 26L28 32Z" fill={MARK} />
      <circle cx="24" cy="20" r="2.2" fill={MARK} />
    </>
  ),
  images: (
    <>
      <path d="M3 13H16V30H3Z" fill={MARK} />
      <path d="M5 27L9 20L14 27Z" fill={SURFACE} />
      <path d="M14 5H29L37 13V37H14Z" fill={TINT} stroke={BRAND} />
      <path d="M29 5V13H37" fill={SURFACE} stroke={BRAND} />
      <path d="M20 24H31M27 20L31 24L27 28" stroke={BRAND} fill="none" />
    </>
  ),
  word: (
    <>
      <path d="M9 5H24L32 13V37H9Z" fill={TINT} stroke={BRAND} />
      <path d="M24 5V13H32" fill={SURFACE} stroke={BRAND} />
      <path d="M14 21L16.5 31L20.5 22L24.5 31L27 21" stroke={MARK} strokeWidth="2.6" fill="none" />
    </>
  ),
  edit: (
    <>
      <path d="M9 5H24L32 13V37H9Z" fill={TINT} stroke={BRAND} />
      <path d="M24 5V13H32" fill={SURFACE} stroke={BRAND} />
      <path d="M14 18H24M14 23H20" stroke={BRAND} fill="none" />
      <path d="M20 34L21 29L33 17L37 21L25 33Z" fill={MARK} stroke={SURFACE} />
    </>
  ),
  sign: (
    <>
      <path d="M9 5H24L32 13V37H9Z" fill={TINT} stroke={BRAND} />
      <path d="M24 5V13H32" fill={SURFACE} stroke={BRAND} />
      <path d="M14 33H27" stroke={BRAND} fill="none" />
      <path d="M13 28C17 18 20 18 18 25C17 30 22 22 24 23C25 24 23 28 34 24" stroke={MARK} strokeWidth="2.4" fill="none" />
    </>
  ),
  watermark: (
    <>
      <path d="M9 5H24L32 13V37H9Z" fill={TINT} stroke={BRAND} />
      <path d="M24 5V13H32" fill={SURFACE} stroke={BRAND} />
      <path d="M20.5 17C25 23 26 25 26 27A5.5 5.5 0 0 1 15 27C15 25 16 23 20.5 17Z" fill={MARK} />
    </>
  ),
};

export default function ToolIcon({ name, size = 32 }: { name: ToolIconName; size?: number }) {
  return (
    <svg
      aria-hidden="true" width={size} height={size} viewBox="0 0 42 42" fill="none"
      strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" className="flex-none"
    >
      {DRAWINGS[name]}
    </svg>
  );
}
