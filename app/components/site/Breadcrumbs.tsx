import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { Crumb } from "../../lib/categories";

/** The way back to the lists this page is in. */
export default function Breadcrumbs({ crumbs, className = "" }: { crumbs: Crumb[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex flex-wrap items-center gap-x-1.5 text-sm text-muted">
        {crumbs.map(({ name, href }, index) => (
          <li key={href} className="flex items-center gap-1.5">
            {index > 0 && <ChevronRight aria-hidden className="size-4" />}
            <Link href={href} className="flex min-h-11 items-center hover:text-ink hover:underline">{name}</Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
