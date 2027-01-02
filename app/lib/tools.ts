import {
  Activity, Code, Columns2, Combine, Crop, DraftingCompass, Droplet, Eraser, FileOutput, FileType, FileType2, FileX, Film, Gem, Globe, Hash, Heading, Headphones,
  Image, ImageDown, ImagePlay, ImageUp, Images, LayoutGrid, Lock, LockOpen, Minimize2, MonitorDown, Music, Pencil, Presentation, RefreshCw, Replace,
  RotateCw, Scaling, ScanLine, ScanText, Scissors, Sheet, Signature, Spline, Table, Tag, TextCursorInput, TextSelect, VolumeX, WandSparkles,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { ToolMaterial } from "../components/ui/ToolIcon";
import type { CategorySlug } from "./categories";
import type { FileKind } from "./fileKinds";

/** The tools that work. Tools that are still to come are in `catalog.ts`. */
export type Tool = {
  name: string;
  description: string;
  href: string;
  /** What the tool does. `ToolIcon` draws it in teal on the material. */
  icon: LucideIcon;
  /** What the tool works on, for its picture. */
  material: ToolMaterial;
  category: CategorySlug;
  /** What the tool opens. PDF is the default. */
  opens?: FileKind;
  /** Other words people search for. */
  words?: string;
  /** Saving uses one of the free files. */
  limited?: boolean;
  /** Takes several files at once. */
  multiple?: boolean;
};

type Listed = Omit<Tool, "category" | "material">;
const group = (title: string, category: CategorySlug, material: ToolMaterial, tools: Listed[]) =>
  ({ title, tools: tools.map((tool): Tool => ({ ...tool, category, material })) });
const pdf = (title: string, tools: Listed[]) => group(title, "pdf", "page", tools);

export const TOOL_GROUPS = [
  pdf("Organize", [
    { name: "Merge PDF", description: "Put files into one PDF", href: "/merge", icon: Combine, multiple: true },
    { name: "Split PDF", description: "Keep only the pages you need", href: "/split", icon: Scissors },
    { name: "Remove pages", description: "Take pages out", href: "/remove-pages", icon: FileX },
    { name: "Extract pages", description: "Save chosen pages as a new PDF", href: "/extract-pages", icon: FileOutput },
    { name: "Organize PDF", description: "Move, turn and copy pages", href: "/organize-pdf", icon: LayoutGrid, multiple: true },
    { name: "Scan to PDF", description: "Use the camera of your phone", href: "/scan-to-pdf", icon: ScanLine, opens: "pictures", multiple: true },
  ]),
  pdf("Optimize", [
    { name: "Compress PDF", description: "Make scans and photos smaller", href: "/compress", icon: Minimize2 },
    { name: "OCR PDF", description: "Make the text in scans searchable", href: "/ocr-pdf", icon: ScanText },
    { name: "Repair PDF", description: "Try to open a broken file", href: "/repair-pdf", icon: Wrench },
  ]),
  pdf("Convert to PDF", [
    { name: "Images to PDF", description: "Put JPG and PNG pictures on pages", href: "/images-to-pdf", icon: Image, opens: "pictures", multiple: true },
    { name: "Word to PDF", description: "From .docx files", href: "/word-to-pdf", icon: FileType, opens: "word" },
    { name: "PowerPoint to PDF", description: "One slide on each page", href: "/powerpoint-to-pdf", icon: Presentation, opens: "slides" },
    { name: "Excel to PDF", description: "Fit sheets to the page", href: "/excel-to-pdf", icon: Table, opens: "excel" },
    { name: "HTML to PDF", description: "From a saved web page", href: "/html-to-pdf", icon: Code, opens: "web" },
  ]),
  pdf("Convert from PDF", [
    { name: "PDF to JPG", description: "Save each page as a picture", href: "/pdf-to-jpg", icon: ImageDown },
    { name: "PDF to Word", description: "Move text and pictures into a .docx", href: "/pdf-to-word", icon: FileType2, limited: true },
    { name: "PDF to PowerPoint", description: "Each page becomes a slide", href: "/pdf-to-powerpoint", icon: MonitorDown },
    { name: "PDF to Excel", description: "Move tables to a sheet", href: "/pdf-to-excel", icon: Sheet },
    { name: "PDF to Markdown", description: "Clean text for notes and code", href: "/pdf-to-markdown", icon: Heading },
  ]),
  pdf("Edit", [
    { name: "Rotate PDF", description: "Turn one page or all", href: "/rotate", icon: RotateCw },
    { name: "Page numbers", description: "Choose the place and style", href: "/page-numbers", icon: Hash },
    { name: "Watermark PDF", description: "Put words on each page", href: "/watermark", icon: Droplet },
    { name: "Edit PDF", description: "Add text, shapes and drawings", href: "/edit-pdf", icon: Pencil, limited: true },
    { name: "Crop PDF", description: "Cut away the edges", href: "/crop-pdf", icon: Crop },
    { name: "PDF forms", description: "Fill in the fields", href: "/pdf-forms", icon: TextCursorInput },
  ]),
  pdf("Security", [
    { name: "Protect PDF", description: "Lock a file with a password", href: "/protect-pdf", icon: Lock, limited: true },
    { name: "Unlock PDF", description: "Remove a password you know", href: "/unlock-pdf", icon: LockOpen },
    { name: "Sign PDF", description: "Draw, type or add a signature", href: "/sign-pdf", icon: Signature, limited: true },
    { name: "Redact PDF", description: "Remove private details", href: "/redact-pdf", icon: Eraser, limited: true },
    { name: "Compare PDF", description: "See what changed", href: "/compare-pdf", icon: Columns2 },
  ]),
  group("Image tools", "image", "picture", [
    { name: "Compress images", description: "Make pictures smaller", href: "/compress-images", icon: Minimize2, opens: "photos", multiple: true },
    { name: "Resize images", description: "Set exact pixels or a file size", href: "/resize-images", icon: Scaling, opens: "images", multiple: true },
    { name: "Crop images", description: "Cut away the edges", href: "/crop-images", icon: Crop, opens: "images", multiple: true },
    { name: "JPG to PNG", description: "Change the format", href: "/jpg-to-png", icon: Replace, opens: "jpg", multiple: true },
    { name: "PNG to JPG", description: "Change the format", href: "/png-to-jpg", icon: RefreshCw, opens: "png", multiple: true },
    { name: "WebP converter", description: "To and from WebP", href: "/webp-converter", icon: Globe, opens: "photos", multiple: true },
    { name: "Image to WebP", description: "Turn JPG and PNG into smaller files", href: "/image-to-webp", icon: ImageUp, opens: "pictures", multiple: true, words: "jpeg convert converter" },
    { name: "SVG converter", description: "Turn drawings into pictures", href: "/svg-converter", icon: Spline, opens: "svg", multiple: true },
    { name: "Watermark images", description: "Put text or a picture on top", href: "/watermark-images", icon: Droplet, opens: "images", multiple: true },
    { name: "Remove metadata", description: "Take out place and camera details", href: "/remove-metadata", icon: Tag, opens: "photos", multiple: true },
    { name: "Remove background", description: "Works on plain backgrounds", href: "/remove-background", icon: WandSparkles, opens: "photos", multiple: true },
  ]),
  group("Video tools", "video", "film", [
    { name: "Video to MP4", description: "Plays almost everywhere", href: "/video-to-mp4", icon: Film, opens: "videos" },
    { name: "Video to WebM", description: "Small files for websites", href: "/video-to-webm", icon: Globe, opens: "videos" },
    { name: "Video to GIF", description: "A short moving picture", href: "/video-to-gif", icon: ImagePlay, opens: "videos" },
    { name: "Compress video", description: "Make the file smaller", href: "/compress-video", icon: Minimize2, opens: "videos" },
    { name: "Trim video", description: "Keep only the part you need", href: "/trim-video", icon: Scissors, opens: "videos" },
    { name: "Resize video", description: "Change the width and height", href: "/resize-video", icon: Scaling, opens: "videos" },
    { name: "Extract audio", description: "Save only the sound", href: "/extract-audio", icon: Music, opens: "videos", multiple: true },
    { name: "Mute video", description: "Take the sound out", href: "/mute-video", icon: VolumeX, opens: "videos" },
    { name: "Rotate video", description: "Turn it the right way up", href: "/rotate-video", icon: RotateCw, opens: "videos" },
    { name: "Frames to images", description: "Save moments as pictures", href: "/frames-to-images", icon: Images, opens: "videos" },
  ]),
  group("Audio tools", "audio", "sound", [
    { name: "Video to MP3", description: "Keep only the sound", href: "/video-to-mp3", icon: Film, opens: "videos", multiple: true },
    { name: "Audio to MP3", description: "Change WAV, AAC or FLAC", href: "/audio-to-mp3", icon: Music, opens: "sounds", multiple: true },
    { name: "Audio to WAV", description: "Full quality, larger files", href: "/audio-to-wav", icon: Activity, opens: "sounds", multiple: true },
    { name: "Audio to AAC", description: "Small files for phones", href: "/audio-to-aac", icon: Headphones, opens: "sounds", multiple: true },
    { name: "Audio to FLAC", description: "Smaller without losing quality", href: "/audio-to-flac", icon: Gem, opens: "sounds", multiple: true },
    { name: "Compress audio", description: "Make the file smaller", href: "/compress-audio", icon: Minimize2, opens: "sounds", multiple: true },
    { name: "Trim audio", description: "Keep only the part you need", href: "/trim-audio", icon: Scissors, opens: "sounds" },
    { name: "Merge audio", description: "Join recordings in order", href: "/merge-audio", icon: Combine, opens: "sounds", multiple: true },
    { name: "Convert audio", description: "Between common formats", href: "/convert-audio", icon: RefreshCw, opens: "sounds", multiple: true },
  ]),
  group("Document tools", "document", "page", [
    { name: "Convert documents", description: "Between Word, text and more", href: "/convert-documents", icon: RefreshCw, opens: "documents" },
    { name: "AutoCAD to PDF & JPG", description: "Convert DWG and DXF drawings", href: "/autocad-to-pdf", icon: DraftingCompass, opens: "drawings", words: "cad jpeg autodesk converter plan to" },
    { name: "Extract text", description: "Copy the words out of a file", href: "/extract-text", icon: TextSelect, opens: "documents" },
    { name: "Document OCR", description: "Read the text in photos and scans", href: "/document-ocr", icon: ScanText, opens: "scans" },
    { name: "Compare documents", description: "See what changed", href: "/compare-documents", icon: Columns2, opens: "documents" },
  ]),
];

/** The tools of one group, by its title. */
export const toolsIn = (title: string) => TOOL_GROUPS.find((group) => group.title === title)?.tools ?? [];

export const ALL_TOOLS = TOOL_GROUPS.flatMap((group) => group.tools);

export const findTool = (href: string) => ALL_TOOLS.find((tool) => tool.href === href)!;

/** Groups with only the tools that match every typed word. */
export function searchGroups<T extends { name: string; description: string; words?: string }>(groups: { title: string; tools: T[] }[], query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return groups.map((group) => ({
    ...group,
    tools: group.tools.filter((tool) => {
      const text = `${group.title} ${tool.name} ${tool.description} ${tool.words ?? ""}`.toLowerCase();
      return words.every((word) => text.includes(word));
    }),
  })).filter((group) => group.tools.length > 0);
}
