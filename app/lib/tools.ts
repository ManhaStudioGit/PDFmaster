import {
  Combine, Droplet, Eraser, FileType2, Hash, Image, ImageDown, Lock, Minimize2, Pencil, RotateCw, Scissors, Signature,
  type LucideIcon,
} from "lucide-react";

/** The tools that work. Tools that are still to come are in `catalog.ts`. */
export type Tool = {
  name: string;
  description: string;
  href: string;
  /** What the tool does. `ToolIcon` draws it in orange on a page. */
  icon: LucideIcon;
  /** What the tool opens. PDF is the default. */
  opens?: "pictures";
  /** Saving uses one of the free files. */
  limited?: boolean;
  /** Takes several files at once. */
  multiple?: boolean;
};

export const TOOL_GROUPS: { title: string; tools: Tool[] }[] = [
  {
    title: "Organize",
    tools: [
      { name: "Merge PDF", description: "Put files into one PDF", href: "/merge", icon: Combine, multiple: true },
      { name: "Split PDF", description: "Keep only the pages you need", href: "/split", icon: Scissors },
    ],
  },
  {
    title: "Optimize",
    tools: [{ name: "Compress PDF", description: "Make scans and photos smaller", href: "/compress", icon: Minimize2 }],
  },
  {
    title: "Convert to PDF",
    tools: [{ name: "Images to PDF", description: "Put JPG and PNG pictures on pages", href: "/images-to-pdf", icon: Image, opens: "pictures", multiple: true }],
  },
  {
    title: "Convert from PDF",
    tools: [
      { name: "PDF to JPG", description: "Save each page as a picture", href: "/pdf-to-jpg", icon: ImageDown },
      { name: "PDF to Word", description: "Move text and pictures into a .docx", href: "/pdf-to-word", icon: FileType2, limited: true },
    ],
  },
  {
    title: "Edit",
    tools: [
      { name: "Rotate PDF", description: "Turn one page or all", href: "/rotate", icon: RotateCw },
      { name: "Page numbers", description: "Choose the place and style", href: "/page-numbers", icon: Hash },
      { name: "Watermark PDF", description: "Put words on each page", href: "/watermark", icon: Droplet },
      { name: "Edit PDF", description: "Add text, shapes and drawings", href: "/edit-pdf", icon: Pencil, limited: true },
    ],
  },
  {
    title: "Security",
    tools: [
      { name: "Protect PDF", description: "Lock a file in an encrypted ZIP", href: "/protect-pdf", icon: Lock, limited: true },
      { name: "Sign PDF", description: "Draw, type or add a signature", href: "/sign-pdf", icon: Signature, limited: true },
      { name: "Redact PDF", description: "Remove private details", href: "/redact-pdf", icon: Eraser, limited: true },
    ],
  },
];

export const ALL_TOOLS = TOOL_GROUPS.flatMap((group) => group.tools);

export const findTool = (href: string) => ALL_TOOLS.find((tool) => tool.href === href)!;

/** Groups with only the tools that match every typed word. */
export function searchGroups<T extends { name: string; description: string }>(groups: { title: string; tools: T[] }[], query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return groups.map((group) => ({
    ...group,
    tools: group.tools.filter((tool) => {
      const text = `${group.title} ${tool.name} ${tool.description}`.toLowerCase();
      return words.every((word) => text.includes(word));
    }),
  })).filter((group) => group.tools.length > 0);
}
