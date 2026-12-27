import type { LucideIcon } from "lucide-react";

/** A file before or after the work, for tools that don't show its pages. */
export default function FileCard({ icon: Icon, name, detail, strong = false }: {
  icon: LucideIcon;
  name: string;
  detail: string;
  /** The new file. */
  strong?: boolean;
}) {
  return (
    <div className={`flex w-full min-w-0 items-center gap-4 rounded-2xl border-2 bg-surface p-5 shadow-card ${strong ? "border-brand" : "border-transparent"}`}>
      <span className={`grid size-14 flex-none place-items-center rounded-xl ${strong ? "bg-brand text-on-brand" : "bg-tint text-accent"}`}><Icon aria-hidden className="size-7" /></span>
      <span className="min-w-0">
        <span className="block text-lg font-semibold leading-tight [overflow-wrap:anywhere]">{name}</span>
        <span className="mt-0.5 block text-muted">{detail}</span>
      </span>
    </div>
  );
}
