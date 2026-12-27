import { ArrowRight, ChevronDown, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { buttonClass } from "../ui/Button";
import Chip from "../ui/Chip";
import ToolCard from "../ui/ToolCard";
import ToolIcon from "../ui/ToolIcon";
import { MENUS } from "../../lib/menus";
import { PLANNED, PLAN_LINES, PLANS } from "../../lib/plans";
import { ALL_TOOLS } from "../../lib/tools";
import type { Place } from "./SiteHeader";

/** Passing over the bar on the way to something else opens nothing. */
const OPEN_AFTER = 120;
const CLOSE_AFTER = 220;

type PanelProps = { title: string; all: { href: string; name: string }; featured: React.ReactNode; children: React.ReactNode };

function Panel({ title, all, featured, children }: PanelProps) {
  return (
    <div className="page-width grid grid-cols-[minmax(0,1fr)_340px] gap-12 py-10">
      <div>
        <div className="mb-5 flex items-center justify-between">
          <p className="font-heading text-xl font-bold tracking-tight">{title}</p>
          <Link href={all.href} className="flex min-h-11 items-center gap-1.5 font-semibold text-accent hover:underline">{all.name}<ArrowRight aria-hidden className="size-[18px]" /></Link>
        </div>
        {children}
      </div>
      <div className="flex flex-col items-start rounded-[20px] bg-tint p-8">{featured}</div>
    </div>
  );
}

function PricingPanel() {
  return (
    <Panel
      title="Pricing" all={{ href: "/pricing", name: "Compare plans" }}
      featured={(
        <>
          <p className="text-sm font-semibold text-accent">Featured</p>
          <p className="mt-3 font-display text-[28px] font-semibold leading-tight tracking-tight">Everything is free today</p>
          <p className="mb-7 mt-3 flex-1">All {ALL_TOOLS.length} tools work without an account. Five of them have a limit, and it is higher with a free one.</p>
          <Link href="/sign-up" className={buttonClass("primary")}>Create account</Link>
        </>
      )}
    >
      <ul className="grid grid-cols-2 gap-4">
        {PLANS.map((plan) => (
          <li key={plan}>
            <Link href="/pricing" className="flex h-full min-h-28 flex-col justify-center rounded-2xl border border-line bg-surface p-5 hover:border-brand hover:bg-tint">
              <span className="flex items-center justify-between font-semibold">{plan}{PLANNED.includes(plan) && <Chip kind="warning">Coming soon</Chip>}</span>
              <span className="mt-1 text-[15px] text-muted">{PLAN_LINES[plan]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/** The menu of large screens. Each name opens a panel with tools and one to try, on hover, on click or with the keyboard. */
export default function MainMenu({ current }: { current?: Place }) {
  const [open, setOpen] = useState<Place | null>(null);
  const nav = useRef<HTMLElement>(null);
  const timer = useRef(0);
  /** What hovering opened. The click that often follows must not close it again. */
  const hovered = useRef<Place | null>(null);

  const later = (next: Place | null, wait: number) => {
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      hovered.current = next;
      setOpen(next);
    }, wait);
  };
  const now = (next: Place | null) => {
    clearTimeout(timer.current);
    setOpen(next);
  };

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!nav.current?.contains(event.target as Node)) setOpen(null); };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const inside = nav.current?.contains(document.activeElement);
      setOpen(null);
      if (inside) nav.current?.querySelector<HTMLElement>("[aria-expanded=true]")?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const items: { place: Place; name: string; panel: React.ReactNode }[] = [
    ...MENUS.map(({ slug, name, tools, all, featured }) => ({
      place: slug, name,
      panel: (
        <Panel
          title={`${name} tools`} all={all}
          featured={(
            <>
              {featured.tool ? <ToolIcon icon={featured.tool.icon} material={featured.tool.material} size={72} /> : <Sparkles aria-hidden strokeWidth={1.6} className="size-16 text-accent" />}
              <p className="mt-6 text-sm font-semibold text-accent">Featured</p>
              <p className="mt-1.5 font-display text-[28px] font-semibold leading-tight tracking-tight">{featured.title}</p>
              <p className="mb-7 mt-3 flex-1">{featured.text}</p>
              <Link href={featured.link.href} className={buttonClass("primary")}>{featured.link.name}</Link>
            </>
          )}
        >
          <ul className="grid grid-cols-3 gap-3">{tools.map((tool) => <li key={tool.name}><ToolCard tool={tool} iconSize={36} small /></li>)}</ul>
        </Panel>
      ),
    })),
    { place: "pricing", name: "Pricing", panel: <PricingPanel /> },
  ];

  return (
    <nav
      ref={nav} aria-label="Main" className="ml-3 max-xl:hidden min-[1380px]:ml-8"
      onPointerLeave={(event) => event.pointerType === "mouse" && later(null, CLOSE_AFTER)}
      onBlur={(event) => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) now(null); }}
    >
      <ul className="flex min-[1380px]:gap-1">
        {items.map(({ place, name, panel }) => {
          const isOpen = open === place;
          return (
            <li key={place} onPointerEnter={(event) => event.pointerType === "mouse" && later(place, open ? 60 : OPEN_AFTER)}>
              <button
                type="button" aria-expanded={isOpen} aria-controls={isOpen ? `menu-${place}` : undefined} aria-current={current === place ? "true" : undefined}
                onClick={() => {
                  now(isOpen && hovered.current !== place ? null : place);
                  hovered.current = null;
                }}
                className="flex min-h-11 items-center gap-1 whitespace-nowrap rounded-[10px] px-2.5 font-medium min-[1380px]:gap-1.5 min-[1380px]:px-3 hover:bg-tint aria-expanded:bg-tint aria-[current]:font-bold"
              >
                {name}<ChevronDown aria-hidden className={`size-4 text-muted transition-transform ${isOpen ? "rotate-180" : ""}`} />
              </button>
              {isOpen && (
                // Following a link closes the panel, also when the page stays the same.
                <div
                  id={`menu-${place}`} onClick={(event) => (event.target as HTMLElement).closest("a") && now(null)}
                  className="absolute inset-x-0 top-full max-h-[calc(100dvh-5.5rem)] overflow-y-auto border-y border-line bg-surface shadow-float"
                >
                  {panel}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
