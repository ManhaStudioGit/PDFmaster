import { ChevronsLeftRight } from "lucide-react";
import { useState } from "react";

const label = "pointer-events-none absolute top-3.5 rounded-lg bg-bar px-2.5 py-1 text-sm font-semibold text-white";

/** Two versions of one page with a line between them that can be dragged. */
export default function BeforeAfter({ before, after, beforeLabel, afterLabel }: {
  before: React.ReactNode;
  after: React.ReactNode;
  beforeLabel: string;
  afterLabel: string;
}) {
  const [share, setShare] = useState(50);
  // The middle of the browser's own handle, which is 16 pixels wide.
  const line = `calc(8px + ${share / 100} * (100% - 16px))`;
  return (
    <div role="group" aria-label="Compare before and after" className="relative flex-none select-none">
      {after}
      <div className="absolute inset-0" style={{ clipPath: `inset(0 calc(100% - ${line}) 0 0)` }}>{before}</div>
      <input
        type="range" min={0} max={100} value={share} onChange={(event) => setShare(event.target.valueAsNumber)}
        aria-label="How much of the page shows the original" aria-valuetext={`${share}% before, ${100 - share}% after`}
        className="peer absolute inset-0 size-full cursor-ew-resize touch-pan-y opacity-0 [&::-webkit-slider-thumb]:h-full [&::-webkit-slider-thumb]:w-4"
      />
      <span aria-hidden className="pointer-events-none absolute inset-y-0 -ml-0.5 w-1 bg-brand" style={{ left: line }} />
      <span
        aria-hidden style={{ left: line }}
        className="pointer-events-none absolute top-1/2 -ml-6 -mt-6 grid size-12 place-items-center rounded-full bg-brand text-on-brand outline-ink peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2"
      >
        <ChevronsLeftRight className="size-6" />
      </span>
      <span className={`${label} left-3.5`}>{beforeLabel}</span>
      <span className={`${label} right-3.5`}>{afterLabel}</span>
    </div>
  );
}
