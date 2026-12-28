"use client";

import { HardDrive, LayoutGrid } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import SiteFooter from "../components/site/SiteFooter";
import SiteHeader from "../components/site/SiteHeader";
import Chip from "../components/ui/Chip";
import SearchField from "../components/ui/SearchField";
import ToolCard from "../components/ui/ToolCard";
import { CATALOG, countTools } from "../lib/catalog";
import { CATEGORIES, categoryHref, type CategorySlug } from "../lib/categories";
import { isTyping } from "../lib/keyboard";
import { count } from "../lib/pageOrder";
import { searchGroups } from "../lib/tools";

const INTROS: Record<CategorySlug, string> = {
  pdf: "Put pages in order, change formats, edit, sign and protect.",
  image: "Make pictures smaller, change their size or turn them into another format.",
  video: "Trim, turn, shrink and convert clips.",
  audio: "Convert, trim and join sound.",
  document: "Work with text files, whatever program made them.",
  ai: "Summaries, translations and answers. These tools will ask before they send anything.",
};

const everything = CATEGORIES.flatMap(({ slug }) => CATALOG[slug]);

/** Every tool of one category, or of all of them. A search always looks through all. */
export default function Directory({ category, guide }: {
  category?: CategorySlug;
  /** Help with choosing, below the tools. */
  guide?: React.ReactNode;
}) {
  const search = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const searching = query.trim() !== "";
  const groups = searching ? searchGroups(everything, query) : category ? CATALOG[category] : everything;
  const found = groups.reduce((sum, group) => sum + group.tools.length, 0);
  const title = category ? `${CATEGORIES.find(({ slug }) => slug === category)!.name} tools` : "All tools";
  const { ready, planned } = countTools(category ? [category] : CATEGORIES.map(({ slug }) => slug));

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || isTyping(event.target)) return;
      if (document.querySelector("dialog[open]")) return;
      event.preventDefault();
      search.current?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const places = [
    { href: "/tools", name: "All tools", icon: LayoutGrid, note: "", current: !category },
    ...CATEGORIES.map(({ slug, name, icon }) => {
      const total = countTools([slug]).ready;
      return { href: categoryHref(slug), name, icon, note: total ? `${total}` : "Soon", current: slug === category };
    }),
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader current={category} />
      <div className="border-b border-line">
        <div className="page-width flex flex-col gap-6 pb-12 pt-10 lg:flex-row lg:items-end lg:pb-20 lg:pt-20">
          <div className="flex-1">
            <h1 className="page-title">{title}</h1>
            <p className="mt-4 max-w-[56ch] text-lg text-muted">
              {category ? INTROS[category] : "Everything ManhaTools does now, and what comes next."}{" "}
              {ready > 0 ? `${count(ready, "tool")} ready, ${planned} coming soon.` : `${count(planned, "tool")} coming soon.`}
            </p>
          </div>
          <SearchField inputRef={search} value={query} onChange={setQuery} className="lg:w-[440px]" />
        </div>
      </div>

      <div className="page-width flex flex-1 flex-col gap-10 pb-24 pt-8 lg:flex-row lg:gap-16 lg:pb-32 lg:pt-16">
        <nav aria-label="Categories" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:-mx-8 md:px-8 lg:mx-0 lg:sticky lg:top-28 lg:w-[240px] lg:flex-none lg:flex-col lg:gap-2 lg:self-start lg:overflow-visible lg:p-0">
          {places.map(({ href, name, icon: Icon, note, current }) => (
            <Link
              key={href} href={href} aria-current={current ? "page" : undefined}
              className={`flex min-h-[52px] flex-none items-center gap-3 rounded-xl border px-3.5 ${
                current ? "border-brand bg-tint font-bold lg:border-transparent" : "border-line bg-surface font-medium hover:bg-tint lg:border-transparent lg:bg-transparent"
              }`}
            >
              <span className={`grid size-8 flex-none place-items-center rounded-[9px] ${current ? "bg-brand text-on-brand" : "bg-tint"}`}><Icon aria-hidden className="size-[17px]" /></span>
              <span className="flex-1 whitespace-nowrap">{name}</span>
              <span className="text-sm font-medium text-muted">{note}</span>
            </Link>
          ))}
        </nav>

        <div className="flex min-w-0 flex-1 flex-col gap-12 lg:gap-16">
          <p role="status" className="sr-only">{searching && `${count(found, "tool")} found`}</p>
          <div className="flex flex-wrap items-center gap-x-[18px] gap-y-2 text-sm text-muted">
            <span className="flex items-center gap-2"><HardDrive aria-hidden className="size-[17px] text-success" />Ready tools run on your device</span>
            <span className="flex items-center gap-2"><Chip kind="quiet">Coming soon</Chip>Planned, can&apos;t be used yet</span>
          </div>
          {found === 0 && <p className="py-10 text-center text-muted">No tool matches that. Try a word like &quot;sign&quot;.</p>}
          {groups.map((group) => (
            <section key={group.title} aria-label={group.title}>
              <h2 className="font-heading text-[22px] font-bold leading-tight tracking-tight">{group.title}</h2>
              <ul className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 min-[1380px]:grid-cols-3 lg:gap-5">
                {group.tools.map((tool) => <li key={tool.name}><ToolCard tool={tool} iconSize={40} /></li>)}
              </ul>
            </section>
          ))}
        </div>
      </div>
      {guide}
      <SiteFooter />
    </div>
  );
}
