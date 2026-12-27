import {
  Activity, Archive, Combine, Film, Gem, Globe, Headphones, ImagePlay, Images, Languages, MessageCircle, Minimize2, Music, RefreshCw,
  RotateCw, Scaling, ScanText, Scissors, Search, Smartphone, Sparkles, VolumeX, type LucideIcon,
} from "lucide-react";
import type { ToolMaterial } from "../components/ui/ToolIcon";
import type { CategorySlug } from "./categories";
import { findTool, toolsIn, type Tool } from "./tools";

/** A tool that is planned but can't be used yet. It has no address, so nothing can link to it. */
export type PlannedTool = Pick<Tool, "name" | "description" | "icon" | "material"> & { href?: undefined };
export type CatalogTool = Tool | PlannedTool;
type Group = { title: string; tools: CatalogTool[] };

const soon = (material: ToolMaterial) => (name: string, description: string, icon: LucideIcon): PlannedTool => ({ name, description, icon, material });
const pdf = soon("page");
const image = soon("picture");
const video = soon("film");
const audio = soon("sound");
const ai = soon("text");

/** The ready tools of a group, followed by the planned ones. */
const group = (title: string, ...planned: PlannedTool[]): Group => ({ title, tools: [...toolsIn(title), ...planned] });

/** Every tool of ManhaTools, ready or planned. */
export const CATALOG: Record<CategorySlug, Group[]> = {
  pdf: [
    group("Organize"),
    group("Optimize", pdf("OCR PDF", "Make the text in scans searchable", ScanText)),
    group("Convert to PDF"),
    group("Convert from PDF", pdf("PDF to PDF/A", "For long storage", Archive)),
    group("Edit"),
    group("Security"),
    group("Intelligence", ai("AI summarizer", "The main points", Sparkles), ai("Translate PDF", "Read it in your language", Languages)),
  ],
  image: [
    group("Image tools", image("HEIC converter", "Open iPhone photos anywhere", Smartphone)),
    { title: "Pictures and PDF", tools: ["/images-to-pdf", "/pdf-to-jpg"].map(findTool) },
  ],
  video: [
    group(
      "Video tools",
      video("Video to MP4", "Plays almost everywhere", Film),
      video("Video to WebM", "Small files for websites", Globe),
      video("Video to GIF", "A short moving picture", ImagePlay),
      video("Compress video", "Make the file smaller", Minimize2),
      video("Trim video", "Keep only the part you need", Scissors),
      video("Resize video", "Change the width and height", Scaling),
      video("Extract audio", "Save only the sound", Music),
      video("Mute video", "Take the sound out", VolumeX),
      video("Rotate video", "Turn it the right way up", RotateCw),
      video("Frames to images", "Save moments as pictures", Images),
    ),
  ],
  audio: [
    group(
      "Audio tools",
      audio("Video to MP3", "Keep only the sound", Film),
      audio("Audio to MP3", "Change WAV, AAC or FLAC", Music),
      audio("Audio to WAV", "Full quality, larger files", Activity),
      audio("Audio to AAC", "Small files for phones", Headphones),
      audio("Audio to FLAC", "Smaller without losing quality", Gem),
      audio("Compress audio", "Make the file smaller", Minimize2),
      audio("Trim audio", "Keep only the part you need", Scissors),
      audio("Merge audio", "Join recordings in order", Combine),
      audio("Convert audio", "Between common formats", RefreshCw),
    ),
  ],
  document: [group("Document tools", pdf("Document OCR", "Read the text in scans", ScanText))],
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

export function countTools(slug: CategorySlug) {
  const tools = CATALOG[slug].flatMap((group) => group.tools);
  const ready = tools.filter(isReady).length;
  return { ready, planned: tools.length - ready };
}
