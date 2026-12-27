import { CATALOG, countTools, type CatalogTool } from "./catalog";
import { CATEGORIES, categoryHref, type CategorySlug } from "./categories";
import { findTool, type Tool } from "./tools";

type Featured = {
  title: string;
  text: string;
  link: { href: string; name: string };
  /** Drawn large above the words. */
  tool?: Tool;
};
export type Menu = {
  slug: CategorySlug;
  name: string;
  tools: CatalogTool[];
  all: { href: string; name: string };
  featured: Featured;
};

const SHOWN = 9;
const PDF_TOOLS = ["/merge", "/split", "/compress", "/edit-pdf", "/sign-pdf", "/pdf-to-word", "/pdf-to-jpg", "/images-to-pdf", "/protect-pdf"];

const feature = (href: string, title: string, text: string): Featured => {
  const tool = findTool(href);
  return { title, text, link: { href, name: `Open ${tool.name}` }, tool };
};
const FEATURED: Record<CategorySlug, Featured> = {
  pdf: feature("/ocr-pdf", "Search in your scans", "OCR PDF reads the text in scanned pages, in English and Bangla."),
  image: feature("/remove-background", "Cut out a product", "Take away a plain background and save a picture with clear edges."),
  video: feature("/trim-video", "Only the good part", "Drag two handles and save the part between them."),
  audio: feature("/merge-audio", "Make one recording", "Put several files in order, with a pause between them if you like."),
  document: feature("/compare-documents", "See what changed", "Put two versions side by side and step through every change."),
  ai: { title: "They ask you first", text: "Some AI tools will need a server. You will see what is sent, and you decide.", link: { href: "/tools/ai", name: "What is planned" } },
};

/** What opens under each category in the navigation. */
export const MENUS: Menu[] = CATEGORIES.map(({ slug, name }) => {
  const { ready } = countTools([slug]);
  const kind = slug === "pdf" || slug === "ai" ? name : name.toLowerCase();
  return {
    slug, name,
    tools: slug === "pdf" ? PDF_TOOLS.map(findTool) : CATALOG[slug][0].tools.slice(0, SHOWN),
    all: { href: categoryHref(slug), name: ready ? `See all ${ready} ${kind} tools` : `See all ${kind} tools` },
    featured: FEATURED[slug],
  };
});
