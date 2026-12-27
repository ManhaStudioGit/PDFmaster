import { ArrowRight, ChevronDown } from "lucide-react";
import Link from "next/link";
import Chip from "../ui/Chip";
import ToolIcon from "../ui/ToolIcon";
import { isReady } from "../../lib/catalog";
import { CATEGORIES } from "../../lib/categories";
import { MENUS } from "../../lib/menus";
import type { Place } from "./SiteHeader";

/** The menu of small screens. Each category unfolds, one at a time. */
export default function SmallMenu({ current, onClose }: { current?: Place; onClose: () => void }) {
  return (
    <nav aria-label="Main" className="divide-y divide-line border-y border-line">
      {MENUS.map(({ slug, name, tools, all, featured }) => {
        const { icon: Icon } = CATEGORIES.find((category) => category.slug === slug)!;
        return (
          <details key={slug} name="menu" className="group">
            <summary className={`flex min-h-16 cursor-pointer list-none items-center gap-4 text-lg [&::-webkit-details-marker]:hidden ${slug === current ? "font-bold" : "font-semibold"}`}>
              <Icon aria-hidden className="size-[22px] text-accent" /><span className="flex-1">{name}</span>
              <ChevronDown aria-hidden className="size-5 text-muted transition-transform group-open:rotate-180" />
            </summary>
            <ul className="pb-3">
              {tools.map((tool) => (
                <li key={tool.name}>
                  {isReady(tool)
                    ? <Link href={tool.href} onClick={onClose} className="flex min-h-14 items-center gap-4 rounded-xl px-2 font-medium hover:bg-tint"><ToolIcon icon={tool.icon} material={tool.material} size={32} />{tool.name}</Link>
                    : <span className="flex min-h-14 items-center gap-4 px-2 text-muted"><span className="opacity-55 grayscale"><ToolIcon icon={tool.icon} material={tool.material} size={32} /></span><span className="flex-1">{tool.name}</span><Chip kind="quiet">Coming soon</Chip></span>}
                </li>
              ))}
            </ul>
            <div className="mb-3 rounded-2xl bg-tint p-5">
              <p className="text-sm font-semibold text-accent">Featured</p>
              <p className="mt-1 font-heading text-lg font-bold tracking-tight">{featured.title}</p>
              <p className="mt-1">{featured.text}</p>
              <Link href={featured.link.href} onClick={onClose} className="mt-2 flex min-h-11 items-center font-semibold text-accent underline underline-offset-2">{featured.link.name}</Link>
            </div>
            <Link href={all.href} onClick={onClose} className="mb-3 flex min-h-12 items-center justify-between px-2 font-semibold text-accent">{all.name}<ArrowRight aria-hidden className="size-5" /></Link>
          </details>
        );
      })}
    </nav>
  );
}
