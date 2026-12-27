import Link from "next/link";
import { Search } from "lucide-react";
import { useState } from "react";
import Dialog from "../ui/Dialog";
import ToolIcon from "../ui/ToolIcon";
import { TOOL_GROUPS } from "../../lib/tools";

function ToolList({ currentHref, onClose }: { currentHref: string; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const groups = TOOL_GROUPS.map((group) => ({
    ...group,
    tools: group.tools.filter((tool) => {
      const text = `${group.title} ${tool.name} ${tool.description}`.toLowerCase();
      return words.every((word) => text.includes(word));
    }),
  })).filter((group) => group.tools.length > 0);

  return (
    <>
      <label className="mt-1 flex h-12 items-center gap-3 rounded-xl border border-control px-3.5 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-brand">
        <Search aria-hidden className="size-5 text-muted" />
        <input
          type="search" aria-label="Find a tool" placeholder="What do you want to do?"
          value={query} onChange={(event) => setQuery(event.target.value)}
          className="min-w-0 flex-1 bg-transparent text-base outline-none! placeholder:text-muted"
        />
      </label>
      <p role="status" className="sr-only">{groups.reduce((sum, group) => sum + group.tools.length, 0)} tools found</p>
      {groups.length === 0 && <p className="py-8 text-center text-muted">No tool matches that. Try a word like &quot;sign&quot;.</p>}
      <div className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-2">
        {groups.map((group) => (
          <section key={group.title}>
            <h3 className="mb-1 text-sm font-semibold text-muted">{group.title}</h3>
            <ul>
              {group.tools.map((tool) => (
                <li key={tool.href}>
                  <Link
                    href={tool.href} onClick={onClose}
                    aria-current={tool.href === currentHref ? "page" : undefined}
                    className="-mx-2 flex items-center gap-3 rounded-xl p-2 hover:bg-tint aria-[current=page]:bg-tint"
                  >
                    <ToolIcon name={tool.icon} size={38} />
                    <span>
                      <span className="block font-semibold">{tool.name}</span>
                      <span className="block text-sm text-muted">{tool.description}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}

type ToolFinderProps = { open: boolean; onClose: () => void; currentHref: string };

export default function ToolFinder({ open, onClose, currentHref }: ToolFinderProps) {
  return (
    <Dialog title="All tools" open={open} onClose={onClose}>
      <ToolList currentHref={currentHref} onClose={onClose} />
    </Dialog>
  );
}
