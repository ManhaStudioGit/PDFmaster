import { Archive, Languages, MessageCircle, Search, Smartphone, Sparkles, type LucideIcon } from "lucide-react";
import type { ToolMaterial } from "../components/ui/ToolIcon";
import type { CategorySlug } from "./categories";
import { findTool, toolsIn, type Tool } from "./tools";

/** A tool that is planned but can't be used yet. It has no address, so nothing can link to it. */
export type PlannedTool = Pick<Tool, "name" | "description" | "icon" | "material"> & { href?: undefined; words?: undefined };
export type CatalogTool = Tool | PlannedTool;
type Group = { title: string; tools: CatalogTool[] };

const soon = (material: ToolMaterial) => (name: string, description: string, icon: LucideIcon): PlannedTool => ({ name, description, icon, material });
const pdf = soon("page");
const image = soon("picture");
const ai = soon("text");

/** The ready tools of a group, followed by planned ones and ones from other groups. */
const group = (title: string, ...planned: CatalogTool[]): Group => ({ title, tools: [...toolsIn(title), ...planned] });

/** Every tool of ManhaTools, ready or planned. */
export const CATALOG: Record<CategorySlug, Group[]> = {
  pdf: [
    group("Organize"),
    group("Optimize"),
    group("Convert to PDF", findTool("/autocad-to-pdf")),
    group("Convert from PDF", pdf("PDF to PDF/A", "For long storage", Archive)),
    group("Edit"),
    group("Security"),
    group("Intelligence", ai("AI summarizer", "The main points", Sparkles), ai("Translate PDF", "Read it in your language", Languages)),
  ],
  image: [
    group("Image tools", image("HEIC converter", "Open iPhone photos anywhere", Smartphone)),
    { title: "Pictures and PDF", tools: ["/images-to-pdf", "/pdf-to-jpg"].map(findTool) },
  ],
  video: [group("Video tools")],
  audio: [group("Audio tools")],
  document: [group("Document tools")],
  ai: [
    group(
      "AI tools",
      ai("Summarize", "The main points of a file", Sparkles),
      ai("Translate", "Read a file in your language", Languages),
      ai("Chat with a document", "Ask questions about it", MessageCircle),
      ai("Find and extract", "Pull out names, dates and sums", Search),
    ),
  ],
};

export const isReady = (tool: CatalogTool): tool is Tool => tool.href !== undefined;

/** Counts each tool once, even when it is listed in two places. */
export function countTools(slugs: CategorySlug[]) {
  const tools = [...new Set(slugs.flatMap((slug) => CATALOG[slug]).flatMap((group) => group.tools))];
  const ready = tools.filter(isReady).length;
  return { ready, planned: tools.length - ready };
}
