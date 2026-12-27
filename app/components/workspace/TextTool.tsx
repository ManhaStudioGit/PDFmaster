import { Check, Copy, Info } from "lucide-react";
import { useMemo, useState } from "react";
import Button from "../ui/Button";
import { Choices } from "../ui/Controls";
import FileNameField from "../ui/FileNameField";
import Notice from "../ui/Notice";
import FinishedView from "./FinishedView";
import ToolStart, { type ToolStartProps } from "./ToolStart";
import { ActionBar, CanvasBar, Fact, PanelTitle, SaveButton, Tip, WorkArea, secondAction } from "./Workspace";
import { linesOf, type DocBlock } from "../../lib/docs/blocks.ts";
import { readDocument } from "../../lib/docs/readDocument";
import { toMarkdown, toText, toWebPage } from "../../lib/docs/write.ts";
import { FILE_KINDS } from "../../lib/fileKinds";
import { safeFileName } from "../../lib/pageOrder";
import { ReadableError } from "../../lib/pdfErrors";
import { useOneFile } from "../../lib/useOneFile";
import { useSavedFile } from "../../lib/useSavedFile";

export type TextFormat = "docx" | "md" | "txt" | "html";
const FORMATS: Record<TextFormat, { name: string; hint: string; type: string }> = {
  docx: { name: "Word", hint: "To go on writing.", type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
  md: { name: "Markdown", hint: "For notes, wikis and code.", type: "text/markdown" },
  txt: { name: "Plain text", hint: "Only the words.", type: "text/plain" },
  html: { name: "Web page", hint: "Opens in any browser.", type: "text/html" },
};

const NO_TEXT = "No text was found in this file. If it is a scan, make it readable with OCR PDF first, then try again.";

type TextToolProps = Pick<ToolStartProps, "tool" | "intro" | "steps" | "questions" | "next"> & {
  uploadTitle: string;
  description: string;
  wrongKind: string;
  /** What the tool can make. With more than one, the person chooses. */
  formats: TextFormat[];
  tip: string;
  /** Another way to get the text, such as from a scan. */
  read?: (file: File, say: (words: string) => void) => Promise<DocBlock[]>;
  /** Said when nothing was found. */
  noText?: string;
  onCancel?: () => void;
  /** Settings to choose before the file. */
  children?: React.ReactNode;
};

/** A whole tool that reads the words of a document and saves them in another way. */
export default function TextTool({ tool, intro, steps, questions, next, uploadTitle, description, wrongKind, formats, tip, read = readDocument, noText = NO_TEXT, onCancel, children }: TextToolProps) {
  const [format, setFormat] = useState(formats[0]);
  const [copied, setCopied] = useState(false);
  const opened = useOneFile<DocBlock[]>({
    wrongKind, failed: "This file couldn't be read. It may be damaged, or locked with a password.",
    read: async (file, say) => {
      const blocks = await read(file, say);
      if (linesOf(blocks).length === 0) throw new ReadableError(noText);
      return blocks;
    },
  });
  const { file, content: blocks, errors, setErrors } = opened;
  const saved = useSavedFile(setErrors);
  const text = useMemo(() => {
    if (!blocks) return "";
    return format === "txt" ? toText(blocks) : format === "md" ? toMarkdown(blocks) : toWebPage(blocks, opened.name);
  }, [blocks, format, opened.name]);

  const close = () => {
    opened.close();
    saved.clear();
    setCopied(false);
  };

  if (!file || !blocks) {
    return (
      <ToolStart
        {...{ tool, intro, steps, questions, next }}
        upload={{ title: uploadTitle, description, accept: FILE_KINDS[tool.opens ?? "pdf"], opening: opened.opening, errors, onFiles: opened.open, onCancel: () => { close(); onCancel?.(); } }}
      >
        {children}
      </ToolStart>
    );
  }

  const { name, type } = FORMATS[format];
  const words = linesOf(blocks).reduce((sum, line) => sum + line.split(/\s+/).filter(Boolean).length, 0).toLocaleString("en-US");
  if (saved.finished) {
    return (
      <FinishedView
        tool={tool} {...saved.finished} kind={format === "docx" ? "Word file" : format === "html" ? "web page" : "text"} fileName={safeFileName(opened.name, "document", `.${format}`)}
        contents={`${words} words`} pages={[]} backLabel="Back to the text" onBack={saved.clear} onNewFile={close}
      />
    );
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(format === "html" || format === "docx" ? toText(blocks) : text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (error) {
      console.error(error);
      setErrors(["The text couldn't be copied. Select it on the page and copy it yourself."]);
    }
  };
  const formatted = format === "docx" || format === "html";

  return (
    <WorkArea
      tool={tool} saving={saved.saving}
      settings={(
        <>
          {formats.length > 1 && (
            <div>
              <PanelTitle>Turn into</PanelTitle>
              <div className="mt-3">
                <Choices label="Turn into" hideLabel value={format} onChange={setFormat} options={formats.map((value) => ({ value, label: FORMATS[value].name, hint: FORMATS[value].hint, note: <span className="font-normal text-muted">.{value}</span> }))} />
              </div>
            </div>
          )}
          <div>
            <PanelTitle>Your new file</PanelTitle>
            <div className="mt-3"><FileNameField value={opened.name} onChange={opened.setName} extension={`.${format}`} /></div>
            <dl className="mt-3">
              <Fact label="Words">{words}</Fact>
              <Fact label="Pictures">{formatted ? blocks.filter((block) => block.kind === "picture").length : "Not kept"}</Fact>
            </dl>
          </div>
          <Tip icon={Info}>{tip}</Tip>
          <Button onClick={close} className="self-start md:hidden">Use another file</Button>
        </>
      )}
      actions={(
        <ActionBar name={`${words} words`} detail={<span className="max-md:hidden">Your original file does not change</span>}>
          <Button kind="bar-quiet" onClick={close} disabled={saved.saving} className={secondAction}>Use another file</Button>
          <SaveButton
            saving={saved.saving} progress={null}
            onClick={() => saved.save(async () => (format === "docx" ? (await import("../../lib/docs/writeWord")).writeWord(blocks) : new Blob([text], { type })))}
          >
            Save as .{format}
          </SaveButton>
        </ActionBar>
      )}
    >
      <section aria-label="Text" className="flex min-w-0 flex-1 flex-col bg-canvas">
        {errors.length > 0 && <div className="flex-none px-4 pt-4 lg:px-7"><Notice messages={errors} onClose={() => setErrors([])} /></div>}
        <CanvasBar>
          <span className="min-w-0 flex-1 truncate font-semibold">{file.name}</span>
          <Button icon={copied ? Check : Copy} onClick={() => void copy()}>{copied ? "Copied" : "Copy text"}</Button>
          <span role="status" className="sr-only">{copied && "The text is copied"}</span>
        </CanvasBar>
        <div className="flex min-h-0 flex-1 justify-center px-3 pb-4 lg:px-6 lg:pb-6">
          {formatted
            ? <iframe title={`Preview as ${name}`} sandbox="" srcDoc={text.replace("<style>", "<style>body{padding:32px!important}a{pointer-events:none}")} className="h-full w-full max-w-[820px] rounded-[3px] bg-white shadow-card" />
            : (
              <textarea
                readOnly value={text} aria-label={name} spellCheck={false}
                className={`h-full w-full max-w-[820px] resize-none rounded-xl border border-line bg-surface p-5 leading-relaxed lg:p-7 ${format === "md" ? "font-mono text-sm" : "text-base"}`}
              />
            )}
        </div>
      </section>
    </WorkArea>
  );
}
