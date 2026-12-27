"use client";

import { usePathname } from "next/navigation";
import { NEW_DESIGN_PATHS } from "../lib/tools";

/** Hides the site header and footer on pages that bring their own. */
export default function SiteOnly({ children }: { children: React.ReactNode }) {
  return NEW_DESIGN_PATHS.includes(usePathname()) ? null : children;
}
