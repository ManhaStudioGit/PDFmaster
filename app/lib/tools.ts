import type { ToolIconName } from "../components/ui/ToolIcon";

export type Tool = {
  name: string;
  description: string;
  href: string;
  icon: ToolIconName;
  /** What the tool opens. PDF is the default. */
  opens?: "pictures";
  /** Takes several files at once. */
  multiple?: boolean;
};

export const TOOL_GROUPS: { title: string; description: string; tools: Tool[] }[] = [
  {
    title: "Organize",
    description: "Put pages in order",
    tools: [
      { name: "Merge PDF", description: "Combine files", href: "/merge", icon: "merge", multiple: true },
      { name: "Split PDF", description: "Keep the pages you need", href: "/split", icon: "split" },
      { name: "Rotate PDF", description: "Turn pages upright", href: "/rotate", icon: "rotate" },
      { name: "Page numbers", description: "Number every page", href: "/page-numbers", icon: "numbers" },
    ],
  },
  {
    title: "Optimize",
    description: "Get a file ready to share",
    tools: [
      { name: "Compress PDF", description: "Make scans and photos smaller", href: "/compress", icon: "compress" },
      { name: "Redact PDF", description: "Remove private details", href: "/redact-pdf", icon: "redact" },
      { name: "Protect PDF", description: "Lock a file in an encrypted ZIP", href: "/protect-pdf", icon: "protect" },
    ],
  },
  {
    title: "Convert",
    description: "Change the file type",
    tools: [
      { name: "PDF to JPG", description: "Save pages as pictures", href: "/pdf-to-jpg", icon: "jpg" },
      { name: "Images to PDF", description: "Turn photos into one PDF", href: "/images-to-pdf", icon: "images", opens: "pictures", multiple: true },
      { name: "PDF to Word", description: "Move text into a .docx", href: "/pdf-to-word", icon: "word" },
    ],
  },
  {
    title: "Edit",
    description: "Add to the page",
    tools: [
      { name: "Edit PDF", description: "Text, shapes and drawings", href: "/edit-pdf", icon: "edit" },
      { name: "Sign PDF", description: "Place your signature", href: "/sign-pdf", icon: "sign" },
      { name: "Watermark", description: "Stamp text on each page", href: "/watermark", icon: "watermark" },
    ],
  },
];

/** Pages on the new design, which bring their own header. */
export const NEW_DESIGN_PATHS = ["/", "/merge", "/split", "/rotate", "/edit-pdf"];

export const ALL_TOOLS = TOOL_GROUPS.flatMap((group) => group.tools);

/** Groups with only the tools that match every typed word. */
export function searchTools(query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return TOOL_GROUPS.map((group) => ({
    ...group,
    tools: group.tools.filter((tool) => {
      const text = `${group.title} ${tool.name} ${tool.description}`.toLowerCase();
      return words.every((word) => text.includes(word));
    }),
  })).filter((group) => group.tools.length > 0);
}

export const findTool = (href: string) => ALL_TOOLS.find((tool) => tool.href === href)!;
