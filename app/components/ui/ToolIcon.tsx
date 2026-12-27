import type { LucideIcon } from "lucide-react";
import { useId } from "react";

/** What a tool works on. */
export type ToolMaterial = "page" | "picture" | "film" | "sound" | "text";

const MATERIALS: Record<ToolMaterial, React.ReactNode> = {
  page: <><path d="M7 4H23L32 13V38H7Z" /><path d="M23 4V13H32" /></>,
  picture: <><rect x="5" y="7" width="30" height="27" rx="3" /><circle cx="13" cy="15" r="3" fill="currentColor" stroke="none" /><path d="M5 29L15 21L22 27" /></>,
  film: <><rect x="4" y="8" width="32" height="25" rx="3" /><path d="M10 8V33M4 16H10M4 25H10" /></>,
  sound: <><circle cx="20" cy="21" r="16" /><path d="M12 18V24M17 14V28M22 17V25" /></>,
  text: <><rect x="5" y="6" width="29" height="29" rx="8" /><path d="M12 15H24M12 21H19" /></>,
};

const ACTION = { x: 18.5, y: 18.5, width: 24.48, height: 24.48, overflow: "visible" };

/** The material in the text color, and what the tool does to it in orange, with a clear gap between them. */
export default function ToolIcon({ icon: Action, material = "page", size = 32 }: { icon: LucideIcon; material?: ToolMaterial; size?: number }) {
  const gap = useId();
  return (
    <svg
      aria-hidden="true" width={size} height={size} viewBox="0 0 44 44" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" className="flex-none"
    >
      <mask id={gap} maskUnits="userSpaceOnUse" x="0" y="0" width="44" height="44">
        <rect width="44" height="44" fill="white" stroke="none" />
        <Action {...ACTION} color="black" fill="black" strokeWidth={7} />
      </mask>
      <g mask={`url(#${gap})`}>{MATERIALS[material]}</g>
      <Action {...ACTION} color="var(--ui-brand)" strokeWidth={2.6} />
    </svg>
  );
}
