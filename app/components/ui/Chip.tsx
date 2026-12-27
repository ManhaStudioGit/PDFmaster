import type { LucideIcon } from "lucide-react";

const KINDS = {
  success: "bg-success-tint text-success",
  warning: "bg-warning-tint text-warning",
  quiet: "bg-canvas text-muted",
  bar: "bg-bar-chip text-white",
};

/** A short label, such as a state. */
export default function Chip({ kind, icon: Icon, className = "", children }: {
  kind: keyof typeof KINDS;
  icon?: LucideIcon;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span className={`inline-flex h-6 flex-none items-center gap-1.5 whitespace-nowrap rounded-[7px] px-2.5 text-sm font-semibold ${KINDS[kind]} ${className}`}>
      {Icon && <Icon aria-hidden className="size-3.5" />}{children}
    </span>
  );
}
