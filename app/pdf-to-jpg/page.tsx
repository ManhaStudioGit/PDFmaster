"use client";

import { Check, CheckCheck, FlipHorizontal2, Info, Minus, X } from "lucide-react";
import { useState } from "react";
import Button from "../components/ui/Button";
import FileNameField from "../components/ui/FileNameField";
import Notice from "../components/ui/Notice";
import PageNumbersField from "../components/ui/PageNumbersField";
import FinishedView from "../components/workspace/FinishedView";
import PageGrid from "../components/workspace/PageGrid";
import PageViewer from "../components/workspace/PageViewer";
import PdfStart from "../components/workspace/PdfStart";
import { ActionBar, Fact, PageToolButton, PageTools, PanelTitle, SaveButton, Tip, WorkArea, secondAction } from "../components/workspace/Workspace";
import { pagesToJpg } from "../lib/pagePictures";
import { count, safeFileName } from "../lib/pageOrder";
import { findTool } from "../lib/tools";
import { useOnePdf } from "../lib/useOnePdf";
import { useSelection } from "../lib/useSelection";

const TOOL = findTool("/pdf-to-jpg");
const STEPS = [
  { title: "Choose a file", text: "Pick it, or drop it on the page." },
  { title: "Choose the pages", text: "Take all of them, or only the ones you need." },
  { title: "Save", text: "One page gives a JPG. Several come together in a ZIP file." },
];
const QUESTIONS = [
  { title: "Is my file uploaded?", text: "No. The tool runs in your browser, so the file stays on your device." },
  { title: "How sharp are the pictures?", text: "144 pixels per inch. That is enough for screens and everyday printing." },
  { title: "Can I select the text?", text: "No. A picture has no text in it. Keep your PDF if you still need that." },
];
const FAILED = "The pictures couldn't be made. The PDF may be too large for this device.";

export default function PdfToJpgPage() {
  const [viewed, setViewed] = useState<string | null>(null);
  const pdf = useOnePdf({ suffix: "", forEditing: false, onOpen: (opened) => select(opened.map((page) => page.id)) });
  const { source, pages, previews, saved, errors, setErrors } = pdf;
  const { selected, toggle, select } = useSelection(pages.map((page) => page.id));

  if (!source) {
    return (
      <PdfStart
        tool={TOOL} pdf={pdf} intro="Save pages as pictures." description="Choose one file. You pick the pages next."
        steps={STEPS} questions={QUESTIONS} next={["/images-to-pdf", "/pdf-to-word", "/split", "/compress"]}
      />
    );
  }

  const chosen = pages.filter((page) => selected.includes(page.id));
  const single = chosen.length === 1;
  // Pictures in a ZIP carry their page number, and so does a single one.
  const baseName = safeFileName(pdf.name, "pictures", "");
  const fileName = single ? `${baseName}-page-${chosen[0].index + 1}.jpg` : `${baseName}.zip`;

  if (saved.finished) {
    return (
      <FinishedView
        tool={TOOL} {...saved.finished} kind={single ? "JPG" : "ZIP file"} fileName={fileName} contents={count(chosen.length, "picture")}
        pages={chosen.slice(0, 3).map((page) => ({ preview: previews[page.id] }))} onBack={saved.clear} onNewFile={pdf.close}
      >
        {!single && <p className="text-muted">Open the ZIP file to get your pictures. To download just one, go back and choose only that page.</p>}
      </FinishedView>
    );
  }

  const setChosen = (rule: (page: (typeof pages)[number]) => boolean) => select(pages.filter(rule).map((page) => page.id));
  const settings = (
    <>
      <div>
        <PanelTitle>Pages to save</PanelTitle>
        <div className="mt-3">
          <PageNumbersField
            label="Page numbers" value={chosen.map((page) => page.index + 1)} last={pages.length}
            onChange={(numbers) => setChosen((page) => numbers.includes(page.index + 1))}
          />
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <Button onClick={() => setChosen((page) => page.index % 2 === 0)}>Odd pages</Button>
          <Button onClick={() => setChosen((page) => page.index % 2 === 1)}>Even pages</Button>
        </div>
      </div>
      <div>
        <PanelTitle>{single ? "Your picture" : "Your pictures"}</PanelTitle>
        <div className="mt-3"><FileNameField value={pdf.name} onChange={pdf.setName} extension={single ? `-page-${chosen[0].index + 1}.jpg` : ".zip"} /></div>
        <dl className="mt-3">
          <Fact label="Pictures">{chosen.length}</Fact>
          <Fact label="Saved as">{single ? "One JPG file" : "JPG files in a ZIP"}</Fact>
          <Fact label="Sharpness">144 pixels per inch</Fact>
        </dl>
      </div>
      <Tip icon={Info}>Sharp enough for screens and everyday printing.</Tip>
      <Button onClick={pdf.close} className="self-start md:hidden">Use another file</Button>
    </>
  );

  return (
    <WorkArea
      tool={TOOL} settings={settings} saving={saved.saving}
      actions={(
        <ActionBar
          name={`${chosen.length} of ${count(pages.length, "page")} chosen`}
          detail={chosen.length === 0 ? "Choose at least one page" : <span className="max-md:hidden">Your original file does not change</span>}
        >
          <Button kind="bar-quiet" onClick={pdf.close} disabled={saved.saving} className={secondAction}>Use another file</Button>
          <SaveButton
            saving={saved.saving} progress={saved.progress} disabled={chosen.length === 0}
            onClick={() => saved.save((report) => pagesToJpg(source.file, chosen.map((page) => page.index), baseName, report), FAILED)}
          >
            Save {count(chosen.length, "picture")}
          </SaveButton>
        </ActionBar>
      )}
    >
      <section aria-label="Pages" className="flex min-w-0 flex-1 flex-col bg-canvas">
        {errors.length > 0 && <div className="flex-none px-4 pt-4 lg:px-7"><Notice messages={errors} onClose={() => setErrors([])} /></div>}
        <PageTools label="All pages" title={`${chosen.length} chosen`}>
          <PageToolButton icon={CheckCheck} label="Choose all" onClick={() => setChosen(() => true)} />
          <PageToolButton icon={X} label="Choose none" onClick={() => setChosen(() => false)} />
          <PageToolButton icon={FlipHorizontal2} label="Swap" onClick={() => setChosen((page) => !selected.includes(page.id))} />
        </PageTools>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-8 pt-3 lg:px-7">
          <PageGrid
            label="Pages to save"
            className="grid-cols-2 gap-[18px] md:grid-cols-3 lg:grid-cols-[repeat(auto-fill,minmax(180px,1fr))] lg:gap-6"
            pages={pages.map((page) => {
              const isChosen = selected.includes(page.id);
              return {
                id: page.id, preview: previews[page.id], selected: isChosen, faint: !isChosen,
                label: `Page ${page.index + 1}`, caption: `Page ${page.index + 1}`, status: isChosen ? "Save" : "Left out",
              };
            })}
            onToggle={toggle} onLook={setViewed}
          />
        </div>
      </section>

      <PageViewer
        pages={pages.map((page) => ({ id: page.id, pdf: source.pdf, pageNumber: page.index + 1, preview: previews[page.id] }))}
        viewedId={viewed} onView={setViewed}
      >
        {viewed && (
          <Button kind={selected.includes(viewed) ? "secondary" : "primary"} icon={selected.includes(viewed) ? Minus : Check} onClick={() => toggle(viewed, false)}>
            {selected.includes(viewed) ? "Leave this page out" : "Save this page"}
          </Button>
        )}
      </PageViewer>
    </WorkArea>
  );
}
