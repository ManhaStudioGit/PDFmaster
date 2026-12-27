import { useEffect } from "react";
import PageGrid from "./PageGrid";
import type { OnePdf, PdfPage } from "../../lib/useOnePdf";

export type RailExtras = {
  /** Drawn on top of the small page. */
  thumbnail?: (page: PdfPage) => React.ReactNode;
  /** Added to the number of a small page, such as "2 areas". */
  note?: (page: PdfPage) => string;
};

/** All pages of the open PDF, small. Pressing one shows it. */
export function PageList({ pdf, thumbnail, note, className, onShow }: RailExtras & { pdf: OnePdf; className: string; onShow?: () => void }) {
  const { pages, previews, view } = pdf;
  return (
    <PageGrid
      label="Pages" className={className}
      pages={pages.map((page) => {
        const extra = note?.(page);
        const name = `Page ${page.index + 1}`;
        return {
          id: page.id,
          preview: previews[page.id] ?? { width: page.width, height: page.height, url: "" },
          current: page.id === view.currentPage?.id,
          overlay: thumbnail?.(page),
          label: `${name}${extra ? ` ${extra}` : ""}. Show page`,
          caption: <>{name}{" "}{extra && <span className="font-normal text-muted">{extra}</span>}</>,
        };
      })}
      onToggle={(id) => { onShow?.(); view.showPage(id); }}
    />
  );
}

/** The list of pages next to the document on large screens. */
export default function PageRail(props: RailExtras & { pdf: OnePdf }) {
  const currentId = props.pdf.view.currentPage?.id;
  useEffect(() => {
    document.querySelector(`[data-rail] [data-page-id="${currentId}"]`)?.scrollIntoView({ block: "nearest" });
  }, [currentId]);
  return (
    <aside aria-label="Pages" data-rail className="hidden w-[156px] flex-none overflow-y-auto border-r border-line bg-surface px-5 py-5 lg:block">
      <PageList {...props} className="grid-cols-1 gap-3" />
    </aside>
  );
}
