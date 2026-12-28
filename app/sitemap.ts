import type { MetadataRoute } from "next";
import { countTools } from "./lib/catalog";
import { CATEGORIES, categoryHref } from "./lib/categories";
import { SITE_URL } from "./lib/site";
import { ALL_TOOLS } from "./lib/tools";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "", "/tools", ...CATEGORIES.filter(({ slug }) => countTools([slug]).ready > 0).map(({ slug }) => categoryHref(slug)), ...ALL_TOOLS.map(({ href }) => href),
    "/bangla-ocr", "/about", "/pricing", "/contact", "/privacy", "/terms",
  ];
  return [...new Set(paths)].map((path) => ({ url: `${SITE_URL}${path}` }));
}
