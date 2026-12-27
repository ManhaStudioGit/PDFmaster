"use client";

import { FileText } from "lucide-react";
import { useState } from "react";
import Button from "../components/ui/Button";
import FileNameField from "../components/ui/FileNameField";
import { useUsage } from "../components/UsageProvider";
import DocumentPane, { DocumentPage } from "../components/workspace/DocumentPane";
import FinishedView from "../components/workspace/FinishedView";
import LimitDialog, { FreeFilesNote } from "../components/workspace/LimitDialog";
import PdfUpload from "../components/workspace/PdfUpload";
import { ActionBar, PanelTitle, SaveButton, WorkArea, Workspace, secondAction } from "../components/workspace/Workspace";
import { count, pageRanges, safeFileName } from "../lib/pageOrder";
import { findTool } from "../lib/tools";
import { useOnePdf } from "../lib/useOnePdf";
import { pdfToWord } from "../lib/wordFile";

const TOOL = findTool("/pdf-to-word");
const NO_TEXT = "No text was found. This PDF looks like a scan, and this tool can't read text from pictures. It did not count toward your free files.";

export default function PdfToWordPage() {
  const [emptyPages, setEmptyPages] = useState<number[]>([]);
  const { enforce, consume } = useUsage();
  const pdf = useOnePdf({ suffix: "", forEditing: false });
  const { source, pages, previews, saved } = pdf;

  if (!source) {
    return <PdfUpload tool={TOOL} pdf={pdf} title="Drop a PDF to turn into Word" description="Copies the text into a document you can edit. Layout and pictures are not kept." />;
  }

  const fileName = safeFileName(pdf.name, "document", ".docx");
  if (saved.finished) {
    return (
      <Workspace tool={TOOL}>
        <FinishedView
          tool={TOOL} {...saved.finished} kind="Word file" fileName={fileName} contents={`text from ${count(pages.length - emptyPages.length, "page")}`}
          pages={pages.slice(0, 3).map((page) => ({ preview: previews[page.id] }))} onBack={saved.clear} onNewFile={pdf.close}
        >
          {emptyPages.length > 0 && (
            <p className="rounded-xl bg-warning-tint px-4 py-3.5 text-sm text-warning">
              No text was found on {emptyPages.length === 1 ? "page" : "pages"} {pageRanges(emptyPages)}. {emptyPages.length === 1 ? "It may be a scan" : "They may be scans"}.
            </p>
          )}
          <p className="text-muted">The text was copied. Fonts, layout and pictures are not included.</p>
        </FinishedView>
      </Workspace>
    );
  }

  const convert = () => {
    if (!enforce(1)) return;
    void saved.save(async (report) => {
      const result = await pdfToWord(source.file, report);
      setEmptyPages(result.emptyPages);
      if (result.file) consume(1);
      else pdf.setErrors([NO_TEXT]);
      return result.file;
    });
  };

  const settings = (
    <>
      <PanelTitle>Word file</PanelTitle>
      <div>
        <h3 className="text-sm font-semibold">Copied</h3>
        <p className="mt-1 text-muted">All text, with a new page wherever the PDF has one.</p>
        <h3 className="mt-4 text-sm font-semibold">Left out</h3>
        <p className="mt-1 text-muted">Fonts, columns, tables and pictures. Text inside a scan can&apos;t be read.</p>
      </div>
      <FileNameField value={pdf.name} onChange={pdf.setName} extension=".docx" />
      <FreeFilesNote />
      <Button onClick={pdf.close} className="self-start lg:hidden">Use another file</Button>
    </>
  );

  return (
    <WorkArea
      tool={TOOL} settings={settings} saving={saved.saving}
      quick={<p className="text-sm text-muted">Copies the text only. Layout and pictures are left out.</p>}
      actions={(
        <>
          <ActionBar name={source.file.name} detail={count(pages.length, "page")}>
            <Button kind="bar-quiet" onClick={pdf.close} disabled={saved.saving} className={secondAction}>Use another file</Button>
            <SaveButton icon={FileText} saving={saved.saving} progress={saved.progress} onClick={convert}>Convert to Word</SaveButton>
          </ActionBar>
          <LimitDialog />
        </>
      )}
    >
      <DocumentPane
        pdf={pdf}
        renderPage={(page, scale) => <DocumentPage page={page} scale={scale} pdf={source.pdf} preview={previews[page.id]} />}
      />
    </WorkArea>
  );
}
