import Link from "next/link";
import ToolIcon from "../components/ui/ToolIcon";
import type { Tool } from "../lib/tools";

export default function ToolCard({ tool, className = "" }: { tool: Tool; className?: string }) {
  return (
    <Link
      href={tool.href}
      className={`flex h-full flex-col gap-2.5 rounded-[14px] border border-line bg-surface p-3.5 transition-shadow hover:border-brand hover:shadow-card lg:flex-row lg:items-center lg:gap-4 lg:px-[18px] lg:py-4 ${className}`}
    >
      <ToolIcon name={tool.icon} size={46} />
      <span>
        <span className="block text-base font-semibold lg:text-[17px]">{tool.name}</span>
        <span className="block text-sm leading-snug text-muted">{tool.description}</span>
      </span>
    </Link>
  );
}
