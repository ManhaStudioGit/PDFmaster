import Link from "next/link";
import { isReady, type CatalogTool } from "../../lib/catalog";
import Chip from "./Chip";
import ToolIcon from "./ToolIcon";

type ToolCardProps = {
  tool: CatalogTool;
  iconSize?: number;
  /** For lists where many stand close together. */
  small?: boolean;
  /** The icon stands above the words on wider screens. */
  tall?: boolean;
};

/** Opens a tool. A tool that isn't ready yet looks calmer, says so, and is not a link. */
export default function ToolCard({ tool, iconSize = 46, small = false, tall = false }: ToolCardProps) {
  const room = small ? "min-h-20 gap-3.5 px-4 py-3" : tall ? "gap-5 p-5 md:flex-col md:items-start md:gap-6 md:p-7" : "min-h-24 gap-5 p-5";
  const layout = `flex h-full items-center rounded-2xl border ${room}`;
  const ready = isReady(tool);
  const text = (
    <span className="min-w-0 flex-1">
      <span className={`block font-semibold leading-tight ${tall ? "text-lg" : ""}`}>{tool.name}</span>
      <span className="mt-1.5 block text-[15px] leading-snug text-muted">{tool.description}</span>
      {!ready && <Chip kind="quiet" className="mt-2.5">Coming soon</Chip>}
    </span>
  );
  const icon = <ToolIcon icon={tool.icon} material={tool.material} size={iconSize} />;
  if (ready) return <Link href={tool.href} className={`${layout} border-line bg-surface transition-shadow hover:border-brand hover:shadow-card`}>{icon}{text}</Link>;
  return <div className={`${layout} border-dashed border-line`}><span className="flex opacity-55 grayscale">{icon}</span>{text}</div>;
}
