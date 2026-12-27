import Link from "next/link";
import { isReady, type CatalogTool } from "../../lib/catalog";
import Chip from "./Chip";
import ToolIcon from "./ToolIcon";

/** Opens a tool. A tool that isn't ready yet looks calmer, says so, and is not a link. */
export default function ToolCard({ tool, iconSize = 46 }: { tool: CatalogTool; iconSize?: number }) {
  const layout = "flex h-full min-h-[68px] items-center gap-3.5 rounded-[14px] border px-3.5 py-2.5";
  const text = (
    <span className="min-w-0 flex-1">
      <span className="block font-semibold leading-tight">{tool.name}</span>
      <span className="mt-0.5 block text-sm leading-snug text-muted">{tool.description}</span>
    </span>
  );
  if (isReady(tool)) {
    return (
      <Link href={tool.href} className={`${layout} border-line bg-surface transition-shadow hover:border-brand hover:shadow-card`}>
        <ToolIcon icon={tool.icon} material={tool.material} size={iconSize} />{text}
      </Link>
    );
  }
  return (
    <div className={`${layout} border-dashed border-line`}>
      <span className="flex opacity-55 grayscale"><ToolIcon icon={tool.icon} material={tool.material} size={iconSize} /></span>
      {text}
      <Chip kind="quiet">Coming soon</Chip>
    </div>
  );
}
