import { ALL_TOOLS, type Tool } from "./tools";
import { useStored, writeStored } from "./useStored";

const KEY = "manhatools_favorites";
const NONE: string[] = [];

/** The tools the person marked, in their order. They are kept in this browser. */
export function useFavorites() {
  const stored = useStored(KEY, NONE);
  const hrefs = stored ?? NONE;
  const save = (next: string[]) => writeStored(KEY, next);
  return {
    /** Null while they are not known yet. */
    favorites: stored ? hrefs.flatMap((href): Tool | Tool[] => ALL_TOOLS.find((tool) => tool.href === href) ?? []) : null,
    has: (href: string) => hrefs.includes(href),
    toggle: (href: string) => save(hrefs.includes(href) ? hrefs.filter((other) => other !== href) : [...hrefs, href]),
    moveUp: (href: string) => {
      const at = hrefs.indexOf(href);
      if (at < 1) return;
      const next = [...hrefs];
      next.splice(at, 1);
      next.splice(at - 1, 0, href);
      save(next);
    },
  };
}
