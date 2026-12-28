import { AudioLines, Clapperboard, FileText, Files, Image, Sparkles, type LucideIcon } from "lucide-react";

export type CategorySlug = "pdf" | "image" | "video" | "audio" | "document" | "ai";
export type Category = { slug: CategorySlug; name: string; icon: LucideIcon };

export const CATEGORIES: Category[] = [
  { slug: "pdf", name: "PDF", icon: FileText },
  { slug: "image", name: "Image", icon: Image },
  { slug: "video", name: "Video", icon: Clapperboard },
  { slug: "audio", name: "Audio", icon: AudioLines },
  { slug: "document", name: "Document", icon: Files },
  { slug: "ai", name: "AI", icon: Sparkles },
];

export const categoryHref = (slug: CategorySlug) => `/tools/${slug}`;

/** A page that the current one is part of. */
export type Crumb = { name: string; href: string };

export const categoryCrumbs = (slug: CategorySlug): Crumb[] => [
  { name: "All tools", href: "/tools" },
  { name: `${CATEGORIES.find((category) => category.slug === slug)!.name} tools`, href: categoryHref(slug) },
];
