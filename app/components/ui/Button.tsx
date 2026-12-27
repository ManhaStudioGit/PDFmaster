import type { LucideIcon } from "lucide-react";

type Kind = "primary" | "secondary" | "quiet" | "danger" | "bar" | "bar-quiet";

const KINDS: Record<Kind, string> = {
  primary: "border-brand bg-brand text-on-brand hover:border-brand-strong hover:bg-brand-strong",
  secondary: "border-control bg-surface text-ink hover:bg-tint",
  quiet: "border-transparent text-ink hover:bg-tint",
  danger: "border-danger bg-surface text-danger hover:bg-danger-tint",
  bar: "border-bar-brand bg-bar-brand text-on-bar-brand hover:border-white hover:bg-white hover:text-bar-ink",
  "bar-quiet": "border-bar-line text-white hover:bg-white/10",
};

/** Shared by buttons and by links that look like buttons. */
export function buttonClass(kind: Kind = "secondary", extra = "") {
  return `inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border px-4 text-[15px] font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50 ${KINDS[kind]} ${extra}`;
}

type ButtonProps = React.ComponentProps<"button"> & { kind?: Kind; icon?: LucideIcon };

export default function Button({ kind, icon: Icon, className, children, ...props }: ButtonProps) {
  return (
    <button type="button" {...props} className={buttonClass(kind, className)}>
      {Icon && <Icon aria-hidden className="size-[18px] flex-none" />}
      {children}
    </button>
  );
}

type IconButtonProps = Omit<React.ComponentProps<"button">, "aria-label"> & { label: string; icon: LucideIcon };

export function IconButton({ label, icon: Icon, className = "", ...props }: IconButtonProps) {
  return (
    <button
      type="button" aria-label={label} title={label} {...props}
      className={`grid size-11 flex-none place-items-center rounded-[10px] transition-colors hover:bg-tint disabled:pointer-events-none disabled:opacity-40 ${className}`}
    >
      <Icon aria-hidden className="size-5" />
    </button>
  );
}
