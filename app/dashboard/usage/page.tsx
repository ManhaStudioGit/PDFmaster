"use client";

import { Download, Info } from "lucide-react";
import Link from "next/link";
import { useUsage } from "../../components/UsageProvider";
import Button from "../../components/ui/Button";
import ToolIcon from "../../components/ui/ToolIcon";
import { activityTable, dateOf, lastDays, lastMonths, usesByTool } from "../../lib/activity.ts";
import { CATEGORIES } from "../../lib/categories";
import { count } from "../../lib/pageOrder";
import { ALL_TOOLS, type Tool } from "../../lib/tools";
import { useActivity } from "../../lib/useActivity";
import BarChart from "../BarChart";
import FreeFiles from "../FreeFiles";
import { Card, Meter, PageHead } from "../parts";

const DAYS = 28;
const day = (key: string, options: Intl.DateTimeFormatOptions) => dateOf(key).toLocaleDateString("en-GB", options);

export default function Usage() {
  const { owner } = useUsage();
  const known = useActivity(owner);
  const activity = known?.activity ?? {};
  const tools = usesByTool(activity).flatMap(({ href, ...use }) => {
    const tool = ALL_TOOLS.find((one) => one.href === href);
    return tool ? [{ tool, ...use }] : [];
  });
  const total = tools.reduce((sum, use) => sum + use.total, 0);
  const thisMonth = known ? lastMonths(activity, known.today, 1)[0].total : 0;
  const categories = CATEGORIES.map((category) => ({
    ...category, total: tools.reduce((sum, use) => sum + (use.tool.category === category.slug ? use.total : 0), 0),
  })).filter((category) => category.total > 0).sort((a, b) => b.total - a.total);

  const download = () => {
    const nameOf = (href: string) => ALL_TOOLS.find((tool: Tool) => tool.href === href)?.name ?? href;
    const url = URL.createObjectURL(new Blob(["\uFEFF", activityTable(activity, nameOf)], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "manhatools-usage.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  return (
    <>
      <PageHead title="Usage" intro="Files you saved in this browser.">
        <Button icon={Download} onClick={download} disabled={total === 0} className="max-sm:w-full">Download counts</Button>
      </PageHead>
      <div className="grid gap-4 lg:gap-5 xl:grid-cols-2">
        <Card title="Free files"><FreeFiles /></Card>
        <Card title="Saved this month">
          <p className="font-display text-[40px] font-semibold leading-none tracking-tight">{known ? thisMonth : "…"}</p>
          <p className="mt-4 text-[15px] text-muted">With all tools together. {total > thisMonth && `${count(total, "file")} in the last 400 days.`}</p>
        </Card>
        {total > 0 && known ? (
          <>
            <Card title="Files each day" className="xl:col-span-2">
              <BarChart
                title="Files saved each day"
                bars={lastDays(activity, known.today, DAYS).map(({ key, total: files }) => ({
                  key, total: files, label: day(key, { day: "numeric", month: "short" }), name: day(key, { weekday: "long", day: "numeric", month: "long" }),
                }))}
              />
            </Card>
            <Card title="By category">
              <ul className="flex flex-col gap-4">
                {categories.map(({ slug, name, icon: Icon, total: files }) => (
                  <li key={slug} className="flex items-center gap-3">
                    <span className="grid size-10 flex-none place-items-center rounded-[10px] bg-tint text-accent"><Icon aria-hidden className="size-5" /></span>
                    <span className="flex-1">
                      <span className="flex justify-between"><span>{name}</span><strong className="font-semibold tabular-nums">{files}</strong></span>
                      <Meter share={files / categories[0].total} className="mt-1.5" />
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
            <Card title="By tool">
              <table className="w-full text-left">
                <thead><tr className="text-sm text-muted *:pb-2 *:font-medium"><th scope="col">Tool</th><th scope="col" className="text-right">Files</th><th scope="col" className="pl-5">Last used</th></tr></thead>
                <tbody>
                  {tools.slice(0, 12).map(({ tool, total: files, last }) => (
                    <tr key={tool.href} className="*:border-t *:border-line *:py-1">
                      <th scope="row" className="font-semibold"><Link href={tool.href} className="flex min-h-11 items-center gap-2.5 hover:underline"><ToolIcon icon={tool.icon} material={tool.material} size={30} />{tool.name}</Link></th>
                      <td className="text-right tabular-nums">{files}</td>
                      <td className="whitespace-nowrap pl-5 text-muted">{last === known.today ? "Today" : day(last, { day: "numeric", month: "short" })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </>
        ) : known && <Card title="Files each day" className="xl:col-span-2"><p className="py-6 text-muted">Nothing yet. Save a file with any tool, and it is counted here.</p></Card>}
      </div>
      <p className="mt-5 flex items-start gap-3 text-[15px] text-muted"><Info aria-hidden className="mt-0.5 size-[18px] flex-none text-accent" />One use is one save. Opening, previewing and undoing are not counted. Other browsers and devices have their own counts.</p>
    </>
  );
}
