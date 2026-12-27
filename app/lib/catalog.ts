import {
  Activity, Archive, Code, Columns2, Combine, Crop, Droplet, FileOutput, FileText, FileType, FileX, Film, Gem, Globe, Headphones,
  Heading, ImagePlay, Images, Languages, LayoutGrid, LockOpen, MessageCircle, Minimize2, MonitorDown, Music, Presentation, RefreshCw,
  Replace, RotateCw, Scaling, ScanLine, ScanText, Scissors, Search, Sheet, Smartphone, Sparkles, Spline, Table, Tag,
  TextCursorInput, TextSelect, VolumeX, WandSparkles, Wrench, type LucideIcon,
} from "lucide-react";
import type { ToolMaterial } from "../components/ui/ToolIcon";
import type { CategorySlug } from "./categories";
import { findTool, type Tool } from "./tools";

/** A tool that is planned but can't be used yet. It has no address, so nothing can link to it. */
export type PlannedTool = Pick<Tool, "name" | "description" | "icon"> & { href?: undefined; material: ToolMaterial };
export type CatalogTool = Tool | PlannedTool;
type Group = { title: string; tools: CatalogTool[] };

const soon = (material: ToolMaterial) => (name: string, description: string, icon: LucideIcon): PlannedTool => ({ name, description, icon, material });
const pdf = soon("page");
const image = soon("picture");
const video = soon("film");
const audio = soon("sound");
const ai = soon("text");

/** Every tool of ManhaTools, ready or planned. */
export const CATALOG: Record<CategorySlug, Group[]> = {
  pdf: [
    {
      title: "Organize",
      tools: [
        findTool("/merge"),
        findTool("/split"),
        pdf("Remove pages", "Take pages out", FileX),
        pdf("Extract pages", "Save chosen pages as a new PDF", FileOutput),
        pdf("Organize PDF", "Move, turn and copy pages", LayoutGrid),
        pdf("Scan to PDF", "Use the camera of your phone", ScanLine),
      ],
    },
    {
      title: "Optimize",
      tools: [
        findTool("/compress"),
        pdf("Repair PDF", "Try to open a broken file", Wrench),
        pdf("OCR PDF", "Make the text in scans searchable", ScanText),
      ],
    },
    {
      title: "Convert to PDF",
      tools: [
        findTool("/images-to-pdf"),
        pdf("Word to PDF", "From .docx files", FileType),
        pdf("PowerPoint to PDF", "One slide on each page", Presentation),
        pdf("Excel to PDF", "Fit sheets to the page", Table),
        pdf("HTML to PDF", "From a saved web page", Code),
      ],
    },
    {
      title: "Convert from PDF",
      tools: [
        findTool("/pdf-to-jpg"),
        findTool("/pdf-to-word"),
        pdf("PDF to PowerPoint", "Each page becomes a slide", MonitorDown),
        pdf("PDF to Excel", "Move tables to a sheet", Sheet),
        pdf("PDF to PDF/A", "For long storage", Archive),
      ],
    },
    {
      title: "Edit",
      tools: [
        findTool("/rotate"),
        findTool("/page-numbers"),
        findTool("/watermark"),
        findTool("/edit-pdf"),
        pdf("Crop PDF", "Cut away the edges", Crop),
        pdf("PDF forms", "Fill in the fields", TextCursorInput),
      ],
    },
    {
      title: "Security",
      tools: [
        findTool("/protect-pdf"),
        findTool("/sign-pdf"),
        findTool("/redact-pdf"),
        pdf("Unlock PDF", "Remove a password you know", LockOpen),
        pdf("Compare PDF", "See what changed", Columns2),
      ],
    },
    {
      title: "Intelligence",
      tools: [
        ai("AI summarizer", "The main points", Sparkles),
        ai("Translate PDF", "Read it in your language", Languages),
        pdf("PDF to Markdown", "Clean text for notes and code", Heading),
      ],
    },
  ],
  image: [
    {
      title: "Image tools",
      tools: [
        image("Compress images", "Make pictures smaller", Minimize2),
        image("Resize images", "Set exact pixels or a file size", Scaling),
        image("Crop images", "Cut away the edges", Crop),
        image("JPG to PNG", "Change the format", Replace),
        image("PNG to JPG", "Change the format", RefreshCw),
        image("WebP converter", "To and from WebP", Globe),
        image("HEIC converter", "Open iPhone photos anywhere", Smartphone),
        image("SVG converter", "Turn drawings into pictures", Spline),
        image("Image to PDF", "Put pictures on pages", FileText),
        image("Watermark images", "Put text or a picture on top", Droplet),
        image("Remove metadata", "Take out place and camera details", Tag),
        image("Remove background", "Keep only the subject", WandSparkles),
      ],
    },
  ],
  video: [
    {
      title: "Video tools",
      tools: [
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
      ],
    },
  ],
  audio: [
    {
      title: "Audio tools",
      tools: [
        audio("Video to MP3", "Keep only the sound", Film),
        audio("Audio to MP3", "Change WAV, AAC or FLAC", Music),
        audio("Audio to WAV", "Full quality, larger files", Activity),
        audio("Audio to AAC", "Small files for phones", Headphones),
        audio("Audio to FLAC", "Smaller without losing quality", Gem),
        audio("Compress audio", "Make the file smaller", Minimize2),
        audio("Trim audio", "Keep only the part you need", Scissors),
        audio("Merge audio", "Join recordings in order", Combine),
        audio("Convert audio", "Between common formats", RefreshCw),
      ],
    },
  ],
  document: [
    {
      title: "Document tools",
      tools: [
        pdf("Convert documents", "Between Word, text and more", RefreshCw),
        pdf("Extract text", "Copy the words out of a file", TextSelect),
        pdf("Compare documents", "See what changed", Columns2),
        pdf("Document OCR", "Read the text in scans", ScanText),
      ],
    },
  ],
  ai: [
    {
      title: "AI tools",
      tools: [
        ai("Summarize", "The main points of a file", Sparkles),
        ai("Translate", "Read a file in your language", Languages),
        ai("Chat with a document", "Ask questions about it", MessageCircle),
        ai("Find and extract", "Pull out names, dates and sums", Search),
      ],
    },
  ],
};

export const isReady = (tool: CatalogTool): tool is Tool => tool.href !== undefined;

export function countTools(slug: CategorySlug) {
  const tools = CATALOG[slug].flatMap((group) => group.tools);
  const ready = tools.filter(isReady).length;
  return { ready, planned: tools.length - ready };
}
