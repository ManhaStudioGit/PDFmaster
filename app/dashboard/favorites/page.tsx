"use client";

import { ArrowUp } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { IconButton } from "../../components/ui/Button";
import FavoriteButton from "../../components/ui/FavoriteButton";
import SearchField from "../../components/ui/SearchField";
import ToolIcon from "../../components/ui/ToolIcon";
import { count } from "../../lib/pageOrder";
import { TOOL_GROUPS, searchGroups, type Tool } from "../../lib/tools";
import { useFavorites } from "../../lib/useFavorites";
import { Card, PageHead } from "../parts";

function Row({ tool, children }: { tool: Tool; children?: React.ReactNode }) {
  return (
    <li className="flex items-center gap-1 rounded-xl border border-line pr-1.5">
      <Link href={tool.href} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-xl px-3 font-semibold leading-tight hover:underline">
        <ToolIcon icon={tool.icon} material={tool.material} size={34} />{tool.name}
      </Link>
      {children}
      <FavoriteButton tool={tool} />
    </li>
  );
}

export default function Favorites() {
  const { favorites, moveUp } = useFavorites();
  const [query, setQuery] = useState("");
  const groups = searchGroups(TOOL_GROUPS, query);
  return (
    <>
      <PageHead title="Favorites" intro="The tools you want close at hand. They are kept in this browser." />
      <div className="flex flex-col gap-4 lg:gap-5">
        <Card title="Your favorites">
          {favorites?.length === 0 && <p className="pb-2 text-muted">None yet. Press the star beside a tool below.</p>}
          <ul className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
            {favorites?.map((tool, index) => (
              <Row key={tool.href} tool={tool}>
                <IconButton icon={ArrowUp} label={`Move ${tool.name} forward`} disabled={index === 0} onClick={() => moveUp(tool.href)} />
              </Row>
            ))}
          </ul>
        </Card>
        <Card title="All tools">
          <SearchField value={query} onChange={setQuery} className="max-w-[440px]" />
          <p role="status" className="sr-only">{query.trim() && `${count(groups.reduce((sum, group) => sum + group.tools.length, 0), "tool")} found`}</p>
          {groups.length === 0 && <p className="pt-6 text-muted">No tool matches that. Try a word like &quot;sign&quot;.</p>}
          {groups.map(({ title, tools }) => (
            <section key={title} aria-label={title} className="mt-6">
              <h3 className="mb-2.5 text-sm font-semibold text-muted">{title}</h3>
              <ul className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">{tools.map((tool) => <Row key={tool.href} tool={tool} />)}</ul>
            </section>
          ))}
        </Card>
      </div>
    </>
  );
}
