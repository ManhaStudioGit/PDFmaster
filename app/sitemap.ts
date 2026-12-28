import type { MetadataRoute } from "next";
import { CATEGORIES, categoryHref } from "./lib/categories";
import { SITE_URL } from "./lib/site";
import { ALL_TOOLS } from "./lib/tools";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "", "/tools", ...CATEGORIES.map(({ slug }) => categoryHref(slug)), ...ALL_TOOLS.map(({ href }) => href),
    "/pricing", "/contact", "/privacy", "/terms",
  ];
  return [...new Set(paths)].map((path) => ({ url: `${SITE_URL}${path}` }));
}
