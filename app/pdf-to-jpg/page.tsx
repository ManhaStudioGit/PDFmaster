"use client";

import { Images } from "lucide-react";
import Button from "../components/ui/Button";
import FileNameField from "../components/ui/FileNameField";
import Notice from "../components/ui/Notice";
import FinishedView from "../components/workspace/FinishedView";
import PageGrid from "../components/workspace/PageGrid";
import PdfUpload from "../components/workspace/PdfUpload";
import { ActionBar, CanvasBar, PanelTitle, SaveButton, WorkArea, Workspace, secondAction } from "../components/workspace/Workspace";
import { pagesToJpg } from "../lib/pagePictures";
import { count, pageRanges, safeFileName } from "../lib/pageOrder";
import { findTool } from "../lib/tools";
import { useOnePdf } from "../lib/useOnePdf";
import { useSelection } from "../lib/useSelection";

const TOOL = findTool("/pdf-to-jpg");
const FAILED = "The pictures couldn't be made. The PDF may be too large for this device.";

export default function PdfToJpgPage() {
  const pdf = useOnePdf({ suffix: "", forEditing: false, onOpen: (opened) => select(opened.map((page) => page.id)) });
  const { source, pages, previews, saved, errors, setErrors } = pdf;
  const { selected, toggle, select } = useSelection(pages.map((page) => page.id));

  if (!source) {
    return <PdfUpload tool={TOOL} pdf={pdf} title="Drop a PDF to turn into pictures" description="Save every page as a JPG, or only the pages you choose." />;
  }

  const chosen = pages.filter((page) => selected.includes(page.id));
  const single = chosen.length === 1;
  // Pictures in a ZIP carry their page number, and so does a single one.
  const baseName = safeFileName(pdf.name, "pictures", "");
  const fileName = single ? `${baseName}-page-${chosen[0].index + 1}.jpg` : `${baseName}.zip`;

  if (saved.finished) {
    return (
      <Workspace tool={TOOL}>
        <FinishedView
          tool={TOOL} {...saved.finished} kind={single ? "JPG" : "ZIP file"} fileName={fileName} contents={count(chosen.length, "picture")}
          pages={chosen.slice(0, 3).map((page) => ({ preview: previews[page.id] }))} onBack={saved.clear} onNewFile={pdf.close}
        >
          {!single && <p className="text-muted">Open the ZIP file to get your pictures. To download just one, go back and choose only that page.</p>}
        </FinishedView>
      </Workspace>
    );
  }

  const selectAll = () => select(pages.map((page) => page.id));
  const settings = (
    <>
      <div>
        <PanelTitle>Pages to save</PanelTitle>
        <p className="mt-3 max-h-40 overflow-y-auto break-words font-heading text-[28px] font-bold leading-tight tracking-tight">
          {pageRanges(chosen.map((page) => page.index + 1)) || "None"}
        </p>
        <p className="mt-1 text-sm text-muted">
          {single ? "Saved as one JPG file." : "Each page becomes a JPG file. They come together in a ZIP file."}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button className="px-3.5" onClick={selectAll}>All</Button>
        <Button className="px-3.5" onClick={() => select([])}>None</Button>
        <Button className="px-3.5" onClick={() => select(pages.filter((page) => !selected.includes(page.id)).map((page) => page.id))}>Swap</Button>
      </div>
      <FileNameField value={pdf.name} onChange={pdf.setName} extension={single ? `-page-${chosen[0].index + 1}.jpg` : ".zip"} />
      <p className="text-sm text-muted">Pictures are sharp enough for screens and everyday printing (144 pixels per inch).</p>
      <Button onClick={pdf.close} className="self-start lg:hidden">Use another file</Button>
    </>
  );

  return (
    <WorkArea
      tool={TOOL} settings={settings} saving={saved.saving}
      actions={(
        <ActionBar name={source.file.name} detail={chosen.length ? `${chosen.length} of ${count(pages.length, "page")}` : "Choose at least one page"}>
          <Button kind="bar-quiet" onClick={pdf.close} disabled={saved.saving} className={secondAction}>Use another file</Button>
          <SaveButton
            icon={Images} saving={saved.saving} progress={saved.progress} disabled={chosen.length === 0}
            onClick={() => saved.save((report) => pagesToJpg(source.file, chosen.map((page) => page.index), baseName, report), FAILED)}
          >
            Save {count(chosen.length, "picture")}
          </SaveButton>
        </ActionBar>
      )}
    >
      <section aria-label="Pages" className="flex min-w-0 flex-1 flex-col bg-canvas">
        <CanvasBar>
          <PanelTitle>Choose pages</PanelTitle>
          <span className="flex-1" />
          <Button kind="quiet" className="px-3" onClick={() => (chosen.length === pages.length ? select([]) : selectAll())}>
            {chosen.length === pages.length ? "Select none" : "Select all"}
          </Button>
        </CanvasBar>
        {errors.length > 0 && <div className="px-4 pb-3 lg:px-6"><Notice messages={errors} onClose={() => setErrors([])} /></div>}
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-8 pt-2 lg:px-7">
          <PageGrid
            label="Pages to save" className="grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-4 lg:grid-cols-[repeat(auto-fill,minmax(170px,1fr))] lg:gap-6"
            pages={pages.map((page) => ({
              id: page.id, preview: previews[page.id], selected: selected.includes(page.id), faint: !selected.includes(page.id),
              label: `Page ${page.index + 1}`, caption: page.index + 1,
            }))}
            onToggle={toggle}
          />
        </div>
      </section>
    </WorkArea>
  );
}
