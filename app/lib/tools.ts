import type { ToolIconName } from "../components/ui/ToolIcon";

export type Tool = { name: string; description: string; href: string; icon: ToolIconName };

export const TOOL_GROUPS: { title: string; tools: Tool[] }[] = [
  {
    title: "Organize",
    tools: [
      { name: "Merge PDF", description: "Combine files", href: "/merge", icon: "merge" },
      { name: "Split PDF", description: "Keep the pages you need", href: "/split", icon: "split" },
      { name: "Rotate PDF", description: "Turn pages upright", href: "/rotate", icon: "rotate" },
      { name: "Page numbers", description: "Number every page", href: "/page-numbers", icon: "numbers" },
    ],
  },
  {
    title: "Optimize",
    tools: [
      { name: "Compress PDF", description: "Make scans and photos smaller", href: "/compress", icon: "compress" },
      { name: "Redact PDF", description: "Remove private details", href: "/redact-pdf", icon: "redact" },
      { name: "Protect PDF", description: "Lock a file in an encrypted ZIP", href: "/protect-pdf", icon: "protect" },
    ],
  },
  {
    title: "Convert",
    tools: [
      { name: "PDF to JPG", description: "Save pages as pictures", href: "/pdf-to-jpg", icon: "jpg" },
      { name: "Images to PDF", description: "Turn photos into one PDF", href: "/images-to-pdf", icon: "images" },
      { name: "PDF to Word", description: "Move text into a .docx", href: "/pdf-to-word", icon: "word" },
    ],
  },
  {
    title: "Edit",
    tools: [
      { name: "Edit PDF", description: "Text, shapes and drawings", href: "/edit-pdf", icon: "edit" },
      { name: "Sign PDF", description: "Place your signature", href: "/sign-pdf", icon: "sign" },
      { name: "Watermark", description: "Stamp text on each page", href: "/watermark", icon: "watermark" },
    ],
  },
];

/** Tools that fill the whole window and bring their own top bar. */
export const WORKSPACE_PATHS = ["/merge", "/split", "/rotate"];

export const findTool = (href: string) => TOOL_GROUPS.flatMap((group) => group.tools).find((tool) => tool.href === href)!;
