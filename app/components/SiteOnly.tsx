"use client";

import { usePathname } from "next/navigation";
import { WORKSPACE_PATHS } from "../lib/tools";

/** Hides the site header and footer on tools that fill the whole window. */
export default function SiteOnly({ children }: { children: React.ReactNode }) {
  return WORKSPACE_PATHS.includes(usePathname()) ? null : children;
}
