import { useState } from "react";
import Button from "../components/ui/Button";
import Dialog from "../components/ui/Dialog";
import PageNumbersField from "../components/ui/PageNumbersField";
import PageGrid from "../components/workspace/PageGrid";
import { count, idsBetween } from "../lib/pageOrder";
import type { PagePreview } from "../lib/pdfjs";
import { pageId, type PdfSource } from "../lib/usePdfSources";

/** Ticks the pages of one file that go in the new PDF. */
export default function ChoosePages({ source, previews, chosen, onChange, onClose }: {
  /** Undefined while closed. */
  source?: PdfSource;
  previews: Record<string, PagePreview>;
  /** Page positions in the file, from 0. */
  chosen: number[];
  onChange: (chosen: number[]) => void;
  onClose: () => void;
}) {
  const [last, setLast] = useState<string | null>(null);
  const total = source?.pageCount ?? 0;
  const indices = Array.from({ length: total }, (_, index) => index);
  const isChosen = new Set(chosen);
  const ids = source ? indices.map((index) => pageId(source.id, index)) : [];

  // A file without pages is taken away with its own button, so one page always stays.
  const change = (next: number[]) => next.length > 0 && onChange(next);
  const toggle = (id: string, range: boolean) => {
    // Shift does to every page in between what it does to this one.
    const touched = new Set(range && last ? idsBetween(ids, last, id) : [id]);
    const keep = !isChosen.has(ids.indexOf(id));
    setLast(id);
    change(indices.filter((index) => (touched.has(ids[index]) ? keep : isChosen.has(index))));
  };

  return (
    <Dialog title={`Choose pages of ${source?.file.name ?? ""}`} open={Boolean(source)} onClose={onClose}>
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end gap-2.5">
          <div className="min-w-48 flex-1">
            <PageNumbersField label="Pages to use" value={chosen.map((index) => index + 1)} last={total} onChange={(numbers) => change(numbers.map((number) => number - 1))} />
          </div>
          <Button onClick={() => change(indices)} disabled={chosen.length === total} className="min-h-[46px]">Use all</Button>
        </div>
        <PageGrid
          label="Pages to use" className="grid-cols-2 gap-3.5 sm:grid-cols-4"
          pages={indices.map((index) => ({
            id: ids[index], preview: previews[ids[index]], selected: isChosen.has(index), faint: !isChosen.has(index),
            label: `Page ${index + 1}`, caption: `Page ${index + 1}`, status: isChosen.has(index) ? undefined : "Left out",
          }))}
          onToggle={toggle}
        />
        <div className="sticky -bottom-6 -mx-5 -mb-6 flex items-center justify-between gap-4 border-t border-line bg-surface px-5 py-3">
          <p role="status" className="text-muted">
            {chosen.length === 1 && total > 1 ? "1 page used. At least one stays." : `${chosen.length} of ${count(total, "page")} used`}
          </p>
          <Button kind="primary" onClick={onClose} className="px-6">Done</Button>
        </div>
      </div>
    </Dialog>
  );
}
