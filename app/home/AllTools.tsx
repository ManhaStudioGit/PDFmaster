import { ArrowRight } from "lucide-react";
import Link from "next/link";
import ToolIcon from "../components/ui/ToolIcon";
import { CATALOG, isReady } from "../lib/catalog";
import { CATEGORIES, categoryHref } from "../lib/categories";
import { count } from "../lib/pageOrder";
import { ALL_TOOLS } from "../lib/tools";

/** The tools of each category that work today, each once. */
const SHELVES = CATEGORIES.map((category) => ({
  ...category, tools: [...new Set(CATALOG[category.slug].flatMap((group) => group.tools))].filter(isReady),
})).filter(({ tools }) => tools.length > 0);

/** Every ready tool, one short line each. */
export default function AllTools() {
  return (
    <section id="all-tools" aria-labelledby="all-tools-title" className="page-width scroll-mt-20 pt-20 lg:pt-32">
      <h2 id="all-tools-title" className="section-title">All {ALL_TOOLS.length} tools</h2>
      <div className="mt-8 lg:mt-12">
        {SHELVES.map(({ slug, name, icon: Icon, tools }) => (
          <section key={slug} aria-labelledby={`all-${slug}`} className="flex flex-col gap-6 border-t border-line py-10 lg:flex-row lg:gap-16 lg:py-14">
            <div className="flex items-center gap-4 lg:w-[220px] lg:flex-none lg:flex-col lg:items-start">
              <span className="grid size-11 flex-none place-items-center rounded-xl bg-tint"><Icon aria-hidden className="size-[22px]" /></span>
              <div className="flex-1 lg:flex-none">
                <h3 id={`all-${slug}`} className="font-heading text-[22px] font-bold leading-tight tracking-tight">{name} tools</h3>
                <p className="mt-1 text-muted">{count(tools.length, "tool")}</p>
              </div>
              <Link href={categoryHref(slug)} aria-label={`Open ${name} tools`} className="flex min-h-11 items-center gap-2 font-semibold text-accent underline underline-offset-2">Open<ArrowRight aria-hidden className="size-4" /></Link>
            </div>
            <ul className="grid flex-1 content-start grid-cols-2 gap-x-3 gap-y-1 md:grid-cols-3 lg:gap-x-6 lg:gap-y-2 xl:grid-cols-4">
              {tools.map((tool) => (
                <li key={tool.href}>
                  <Link href={tool.href} className="-mx-2 flex min-h-14 items-center gap-3 rounded-xl px-2 py-2 font-medium leading-snug hover:bg-tint">
                    <ToolIcon icon={tool.icon} material={tool.material} size={30} /><span className="min-w-0 flex-1">{tool.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}
