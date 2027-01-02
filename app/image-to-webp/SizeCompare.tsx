import { Fact } from "../components/workspace/Workspace";
import { formatSize } from "../lib/pageOrder";

const shareOf = (before: number, after: number) => Math.round((1 - after / before) * 100);
const words = (before: number, after: number) => {
  const share = shareOf(before, after);
  return share > 0 ? `${share}% smaller` : share < 0 ? `${-share}% larger` : "Same size";
};

function Bar({ label, size, largest, strong = false }: { label: string; size: number; largest: number; strong?: boolean }) {
  return (
    <div>
      <div className="flex justify-between gap-3 text-sm"><span className="text-muted">{label}</span><span className="font-semibold">{formatSize(size)}</span></div>
      <div aria-hidden className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-canvas">
        <div className={`h-full rounded-full transition-[width] ${strong ? "bg-accent" : "bg-control"}`} style={{ width: `${Math.max(2, (size / largest) * 100)}%` }} />
      </div>
    </div>
  );
}

/** How much smaller the shown picture got, and all of them together. */
export default function SizeCompare({ kind, before, after, all }: { kind: string; before: number; after?: number; all?: { before: number; after: number } }) {
  const largest = Math.max(before, after ?? 0);
  return (
    <div>
      <p role="status" className="font-display text-[28px] font-semibold leading-tight tracking-tight">{after === undefined ? "Working it out" : words(before, after)}</p>
      <div className="mt-4 flex flex-col gap-3">
        <Bar label={kind} size={before} largest={largest} />
        <Bar label="WebP" size={after ?? 0} largest={largest} strong />
      </div>
      {all && <dl className="mt-3"><Fact label="All pictures">{words(all.before, all.after)}</Fact></dl>}
    </div>
  );
}
