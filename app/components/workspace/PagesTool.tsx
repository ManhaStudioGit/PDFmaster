import { Check, CheckCheck, FlipHorizontal2, Minus, X } from "lucide-react";
import { useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import Button from "../ui/Button";
import FileNameField from "../ui/FileNameField";
import Notice from "../ui/Notice";
import PageNumbersField from "../ui/PageNumbersField";
import FinishedView from "./FinishedView";
import PageGrid from "./PageGrid";
import PageViewer from "./PageViewer";
import PdfStart from "./PdfStart";
import type { ToolStartProps } from "./ToolStart";
import { ActionBar, PageToolButton, PageTools, PanelTitle, SaveButton, WorkArea, secondAction } from "./Workspace";
import { safeFileName } from "../../lib/pageOrder";
import { SAVE_FAILED } from "../../lib/pdfErrors";
import { useOnePdf } from "../../lib/useOnePdf";
import type { Report } from "../../lib/useSavedFile";
import { useSelection } from "../../lib/useSelection";

/** What the person chose, for making the new file. Pages are counted from 0. */
export type ChosenPages = { file: File; pdf: PDFDocumentProxy; chosen: number[]; pageCount: number; name: string };

type Outcome = {
  /** What the finished file is called on its page, such as "PDF" or "ZIP file". */
  kind?: string;
  contents: string;
  /** Added to the typed name. */
  ending: string;
  /** The main button. */
  button: string;
  /** Left of the button. */
  summary: string;
  /** Why it can't be saved yet. */
  missing?: string;
};

type PagesToolProps = Pick<ToolStartProps, "tool" | "intro" | "steps" | "questions" | "next"> & {
  /** What happens after choosing the file. */
  description: string;
  /** Added to the original name to suggest one for the new file. */
  suffix?: string;
  forEditing?: boolean;
  /** Which pages are chosen when a file opens. */
  start: "all" | "none";
  words: {
    /** Above the page numbers. */
    title: string;
    /** After the number of chosen pages, such as "kept". */
    chosen: string;
    /** Below a page that is chosen, and one that isn't. */
    yes: string;
    no?: string;
    all: string;
    none: string;
    /** On the buttons below a large page. */
    choose: string;
    skip: string;
  };
  /** Chosen pages go away, so those are drawn faintly instead of the others. */
  removes?: boolean;
  outcome: (chosen: number[], pageCount: number) => Outcome;
  make: (pages: ChosenPages, report: Report) => Promise<Uint8Array | Blob | null>;
  failed?: string;
  /** More settings, below the page numbers. */
  children?: React.ReactNode;
  /** Ends the work when the person stops a long save. */
  onStop?: () => void;
  /** Shown with the finished file. */
  note?: (chosen: number[]) => React.ReactNode;
};

/** A whole tool for one PDF, in which the person chooses pages and saves something made from them. */
export default function PagesTool({
  tool, intro, steps, questions, next, description, suffix = "", forEditing = false, start, words, removes = false, outcome, make,
  failed = SAVE_FAILED, children, onStop, note,
}: PagesToolProps) {
  const [viewed, setViewed] = useState<string | null>(null);
  const pdf = useOnePdf({ suffix, forEditing, onOpen: (opened) => select(start === "all" ? opened.map((page) => page.id) : []) });
  const { source, pages, previews, saved, errors, setErrors } = pdf;
  const { selected, toggle, select } = useSelection(pages.map((page) => page.id));

  if (!source) return <PdfStart {...{ tool, intro, steps, questions, next, description, pdf }} />;

  const isChosen = (page: { id: string }) => selected.includes(page.id);
  const inFile = (page: { id: string }) => isChosen(page) !== removes;
  const chosen = pages.filter(isChosen).map((page) => page.index);
  const { kind, contents, ending, button, summary, missing } = outcome(chosen, pages.length);
  const name = safeFileName(pdf.name, "document", "");

  if (saved.finished) {
    return (
      <FinishedView
        tool={tool} {...saved.finished} kind={kind} fileName={`${name}${ending}`} contents={contents}
        pages={pages.filter(inFile).slice(0, 3).map((page) => ({ preview: previews[page.id] }))} onBack={saved.clear} onNewFile={pdf.close}
      >
        {note?.(chosen)}
      </FinishedView>
    );
  }

  const setChosen = (rule: (page: (typeof pages)[number]) => boolean) => select(pages.filter(rule).map((page) => page.id));
  const settings = (
    <>
      <div>
        <PanelTitle>{words.title}</PanelTitle>
        <div className="mt-3">
          <PageNumbersField
            label="Page numbers" value={chosen.map((index) => index + 1)} last={pages.length}
            onChange={(numbers) => setChosen((page) => numbers.includes(page.index + 1))}
          />
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <Button onClick={() => setChosen((page) => page.index % 2 === 0)}>Odd pages</Button>
          <Button onClick={() => setChosen((page) => page.index % 2 === 1)}>Even pages</Button>
        </div>
      </div>
      {children}
      <div>
        <PanelTitle>Your new file</PanelTitle>
        <div className="mt-3"><FileNameField value={pdf.name} onChange={pdf.setName} extension={ending} /></div>
      </div>
      <Button onClick={pdf.close} className="self-start md:hidden">Use another file</Button>
    </>
  );

  return (
    <WorkArea
      tool={tool} settings={settings} saving={saved.saving}
      actions={(
        <ActionBar name={summary} detail={missing ?? <span className="max-md:hidden">Your original file does not change</span>}>
          {onStop && saved.saving
            ? <Button kind="bar-quiet" icon={X} onClick={() => { saved.stop(); onStop(); }}>Stop</Button>
            : <Button kind="bar-quiet" onClick={pdf.close} disabled={saved.saving} className={secondAction}>Use another file</Button>}
          <SaveButton
            saving={saved.saving} progress={saved.progress} disabled={missing !== undefined}
            onClick={() => saved.save((report) => make({ file: source.file, pdf: source.pdf, chosen, pageCount: pages.length, name }, report), failed)}
          >
            {button}
          </SaveButton>
        </ActionBar>
      )}
    >
      <section aria-label="Pages" className="flex min-w-0 flex-1 flex-col bg-canvas">
        {errors.length > 0 && <div className="flex-none px-4 pt-4 lg:px-7"><Notice messages={errors} onClose={() => setErrors([])} /></div>}
        <PageTools label="All pages" title={`${chosen.length} ${words.chosen}`}>
          <PageToolButton icon={CheckCheck} label={words.all} onClick={() => setChosen(() => true)} />
          <PageToolButton icon={X} label={words.none} onClick={() => setChosen(() => false)} />
          <PageToolButton icon={FlipHorizontal2} label="Swap" onClick={() => setChosen((page) => !isChosen(page))} />
        </PageTools>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-8 pt-3 lg:px-7">
          <PageGrid
            label={words.title}
            className="grid-cols-2 gap-[18px] md:grid-cols-3 lg:grid-cols-[repeat(auto-fill,minmax(180px,1fr))] lg:gap-6"
            pages={pages.map((page) => ({
              id: page.id, preview: previews[page.id], selected: isChosen(page), faint: chosen.length > 0 && !inFile(page),
              label: `Page ${page.index + 1}`, caption: `Page ${page.index + 1}`, status: isChosen(page) ? words.yes : words.no,
            }))}
            onToggle={toggle} onLook={setViewed}
          />
        </div>
      </section>

      <PageViewer
        pages={pages.map((page) => ({ id: page.id, pdf: source.pdf, pageNumber: page.index + 1, preview: previews[page.id] }))}
        viewedId={viewed} onView={setViewed}
      >
        {viewed && (
          <Button kind={isChosen({ id: viewed }) ? "secondary" : "primary"} icon={isChosen({ id: viewed }) ? Minus : Check} onClick={() => toggle(viewed, false)}>
            {isChosen({ id: viewed }) ? words.skip : words.choose}
          </Button>
        )}
      </PageViewer>
    </WorkArea>
  );
}
