"use client";

import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { isTyping } from "../lib/keyboard";
import { searchTools } from "../lib/tools";
import ToolCard from "./ToolCard";

export default function ToolList() {
  const search = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const groups = searchTools(query);
  const found = groups.reduce((sum, group) => sum + group.tools.length, 0);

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

  return (
    <section aria-labelledby="all-tools" className="mx-auto max-w-[1296px] px-4 pb-10 pt-9 lg:px-6 lg:pb-[76px] lg:pt-[72px]">
      <div className="mb-5 flex flex-col gap-4 lg:mb-8 lg:flex-row lg:items-center lg:justify-between">
        <h2 id="all-tools" className="font-heading text-[28px] font-bold tracking-tight lg:text-4xl">All tools</h2>
        <label className="flex h-[52px] items-center gap-2.5 rounded-xl border border-control bg-surface px-3.5 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-brand lg:w-[400px]">
          <Search aria-hidden className="size-5 text-muted" />
          <input
            ref={search} type="search" aria-label="Find a tool" placeholder="What do you want to do?"
            value={query} onChange={(event) => setQuery(event.target.value)}
            className="min-w-0 flex-1 bg-transparent text-base outline-none! placeholder:text-muted"
          />
          <kbd aria-hidden className="hidden rounded-md border border-line px-2 py-0.5 text-[13px] font-semibold lg:block">/</kbd>
        </label>
      </div>
      <p role="status" className="sr-only">{query && `${found} tools found`}</p>
      {found === 0 && <p className="py-10 text-center text-muted">No tool matches that. Try a word like &quot;sign&quot;.</p>}
      <div className="grid gap-8 lg:grid-cols-4 lg:gap-[22px]">
        {groups.map(({ title, description, tools }) => (
          <section key={title} aria-label={title} className="flex flex-col gap-3">
            <div className="lg:pb-1.5">
              <h3 className="font-heading text-[21px] font-bold tracking-tight">{title}</h3>
              <p className="mt-0.5 text-muted max-lg:hidden">{description}</p>
            </div>
            <ul className="grid flex-1 grid-cols-2 gap-2.5 lg:auto-rows-fr lg:grid-cols-1">
              {tools.map((tool, index) => {
                // An odd last card takes the whole row on small screens.
                const wide = tools.length % 2 === 1 && index === tools.length - 1;
                return (
                  <li key={tool.href} className={wide ? "max-lg:col-span-2" : ""}>
                    <ToolCard tool={tool} className={wide ? "max-lg:flex-row max-lg:items-center max-lg:gap-3.5" : ""} />
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}
