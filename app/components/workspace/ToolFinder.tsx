import Link from "next/link";
import { useState } from "react";
import Dialog from "../ui/Dialog";
import SearchField from "../ui/SearchField";
import ToolIcon from "../ui/ToolIcon";
import { TOOL_GROUPS, searchGroups } from "../../lib/tools";

function ToolList({ currentHref, onClose }: { currentHref?: string; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const groups = searchGroups(TOOL_GROUPS, query);

  return (
    <>
      <SearchField value={query} onChange={setQuery} className="mt-1" />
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
                    <ToolIcon icon={tool.icon} material={tool.material} size={38} />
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

type ToolFinderProps = { open: boolean; onClose: () => void; currentHref?: string };

export default function ToolFinder({ open, onClose, currentHref }: ToolFinderProps) {
  return (
    <Dialog title="All tools" open={open} onClose={onClose}>
      <ToolList currentHref={currentHref} onClose={onClose} />
    </Dialog>
  );
}
