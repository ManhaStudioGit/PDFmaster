"use client";

import { useUser } from "@clerk/nextjs";
import { HardDrive, LayoutGrid, Star } from "lucide-react";
import Link from "next/link";
import { useUsage } from "../components/UsageProvider";
import { buttonClass } from "../components/ui/Button";
import ToolIcon from "../components/ui/ToolIcon";
import { dateOf, lastMonths, usesByTool } from "../lib/activity.ts";
import { ALL_TOOLS } from "../lib/tools";
import { useActivity } from "../lib/useActivity";
import { useFavorites } from "../lib/useFavorites";
import BarChart from "./BarChart";
import FreeFiles from "./FreeFiles";
import { Card, PageHead } from "./parts";

const MONTHS = 6;

function Months({ owner }: { owner: string }) {
  const known = useActivity(owner);
  const months = known && lastMonths(known.activity, known.today, MONTHS);
  if (!months?.some(({ total }) => total > 0)) return <p className="py-8 text-muted">{known && "Nothing yet. Save a file with any tool, and it is counted here."}</p>;
  return (
    <BarChart
      title="Files saved each month"
      bars={months.map(({ key, total }) => {
        const date = dateOf(`${key}-01`);
        return { key, total, label: date.toLocaleDateString("en", { month: "short" }), name: date.toLocaleDateString("en", { month: "long", year: "numeric" }) };
      })}
    />
  );
}

/** The favorites, or what is used most when there are none. */
function Shortcuts({ owner }: { owner: string }) {
  const { favorites } = useFavorites();
  const known = useActivity(owner);
  const used = known ? usesByTool(known.activity).flatMap(({ href }) => ALL_TOOLS.find((tool) => tool.href === href) ?? []) : [];
  const chosen = (favorites?.length ?? 0) > 0;
  const tools = (chosen ? favorites! : used).slice(0, 6);
  return (
    <Card title={chosen || !tools.length ? "Favorite tools" : "Tools you use most"} link={{ href: "/dashboard/favorites", name: chosen ? "Edit" : "Choose favorites" }}>
      {favorites && tools.length === 0 && (
        <p className="flex gap-3 py-6 text-muted"><Star aria-hidden className="size-5 flex-none text-accent" />Press the star on the page of a tool, and it is always here.</p>
      )}
      <ul className="grid gap-4 sm:grid-cols-2">
        {tools.map((tool) => (
          <li key={tool.href}>
            <Link href={tool.href} className="flex min-h-16 items-center gap-3 rounded-xl border border-line px-3 py-2 font-semibold leading-tight hover:border-brand hover:bg-tint">
              <ToolIcon icon={tool.icon} material={tool.material} size={38} />{tool.name}
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export default function Overview() {
  const { user } = useUser();
  const { owner } = useUsage();
  return (
    <>
      <PageHead title={user?.firstName ? `Hello, ${user.firstName}` : "Your dashboard"} intro="What you have left, and what you use.">
        <Link href="/tools" className={buttonClass("primary", "max-sm:w-full")}><LayoutGrid aria-hidden className="size-[18px]" />Open a tool</Link>
      </PageHead>
      <div className="grid gap-5 lg:gap-7 xl:grid-cols-2">
        <Card title="Free files" link={{ href: "/dashboard/usage", name: "See usage" }}><FreeFiles /></Card>
        <Card title={user ? "Free plan" : "Guest"} tint link={{ href: "/dashboard/plan", name: "See plan" }}>
          <p className="font-display text-[40px] font-semibold leading-none tracking-tight">$0</p>
          <p className="mt-4 max-w-[46ch]">{user ? "Nothing to pay and nothing to renew. Pro is not for sale yet." : "You can use every tool without an account. With a free one you get 50 files instead of 25."}</p>
        </Card>
        <Card title="Files each month"><Months owner={owner} /></Card>
        <Shortcuts owner={owner} />
      </div>
      <p className="mt-7 flex items-start gap-4 rounded-2xl border border-line bg-surface p-6 lg:px-8">
        <HardDrive aria-hidden className="size-[22px] flex-none text-success" />
        <span><strong className="font-semibold">We do not keep your files.</strong> This page only counts them, in this browser. It has no file names and no file contents.</span>
      </p>
    </>
  );
}
