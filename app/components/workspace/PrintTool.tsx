import { Info, Printer } from "lucide-react";
import { useRef, useState } from "react";
import Button from "../ui/Button";
import { Choices, Slider } from "../ui/Controls";
import FileNameField from "../ui/FileNameField";
import Notice from "../ui/Notice";
import { useUsage } from "../UsageProvider";
import { ActionBar, Fact, PanelTitle, SaveButton, Tip, WorkArea, secondAction } from "./Workspace";
import ToolStart, { type ToolStartProps } from "./ToolStart";
import { FILE_KINDS } from "../../lib/fileKinds";
import { safeFileName } from "../../lib/pageOrder";
import { countUse } from "../../lib/useActivity";
import { useOneFile } from "../../lib/useOneFile";

export type PrintPage = {
  /** The inside of the page, or a whole web page. Scripts in it never run, and nothing is loaded from the web. */
  html: string;
  /** Lines about the file in the settings. */
  facts?: { label: string; value: string | number }[];
  /** Pages of a fixed size, such as slides, in pixels. */
  fixed?: { width: number; height: number };
  /** What to choose at first. */
  sideways?: boolean;
  /** Something that didn't come along. */
  note?: string;
};

type PrintToolProps = Pick<ToolStartProps, "tool" | "intro" | "steps" | "questions" | "next"> & {
  uploadTitle: string;
  /** What happens after choosing the file. */
  description: string;
  read: (file: File) => Promise<PrintPage>;
  wrongKind: string;
  failed: string;
  tip: string;
};

const PAPER = { a4: { width: 210, height: 297, name: "A4" }, letter: { width: 215.9, height: 279.4, name: "letter" } };
const MARGIN = 15;
const PIXELS_PER_MM = 96 / 25.4;
/** Keeps the page from loading or running anything. */
const RULES = "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; img-src data: blob:; style-src 'unsafe-inline'; font-src data:\">";

/** Adds our rules at the very start, before anything in the file can count. */
function prepare(html: string, style: string) {
  const extra = `${RULES}<style>${style}</style>`;
  const whole = /<html[\s>]|<head[\s>]|<!doctype/i.test(html);
  if (!whole) return `<!doctype html><html><head><meta charset="utf-8">${extra}</head><body>${html}</body></html>`;
  const page = new DOMParser().parseFromString(html, "text/html");
  page.querySelectorAll("script, base, meta[http-equiv], iframe, object, embed").forEach((element) => element.remove());
  page.head.insertAdjacentHTML("afterbegin", RULES);
  page.head.insertAdjacentHTML("beforeend", `<style>${style}</style>`);
  return `<!doctype html>${page.documentElement.outerHTML}`;
}

/**
 * A whole tool that lays a file out as a page and lets the browser write the PDF.
 * The browser knows every script and font on the device, so text stays text, also in Bangla or Arabic.
 */
export default function PrintTool({ tool, intro, steps, questions, next, uploadTitle, description, read, wrongKind, failed, tip }: PrintToolProps) {
  const [paper, setPaper] = useState<keyof typeof PAPER>("a4");
  const [sideways, setSideways] = useState(false);
  const [size, setSize] = useState(100);
  const { owner } = useUsage();
  const [printed, setPrinted] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const opened = useOneFile({
    wrongKind, failed,
    read: async (file) => {
      const page = await read(file);
      setSideways(page.sideways ?? false);
      setSize(100);
      setPrinted(false);
      return page;
    },
  });
  const { file, content, errors, setErrors } = opened;

  if (!file || !content) {
    return (
      <ToolStart
        {...{ tool, intro, steps, questions, next }}
        upload={{
          title: uploadTitle, description, accept: FILE_KINDS[tool.opens ?? "pdf"], opening: opened.opening, errors, onFiles: opened.open, onCancel: opened.close,
        }}
      />
    );
  }

  const { fixed, facts = [], note } = content;
  const { width, height, name: paperName } = PAPER[paper];
  const sheet = sideways ? { width: height, height: width } : { width, height };
  // As wide on the screen as on the paper, so lines break at the same words.
  const room = fixed ? fixed.width : Math.round((sheet.width - MARGIN * 2) * PIXELS_PER_MM);
  const edge = fixed ? 0 : 40;
  // Links in the preview lead nowhere, so a press can't replace the page.
  const style = `@media screen{a{pointer-events:none}}` + (fixed
    ? `@page{size:${fixed.width}px ${fixed.height}px;margin:0}
*{print-color-adjust:exact;-webkit-print-color-adjust:exact}html{background:#e9f0f2}body{margin:0;width:${fixed.width}px;font-family:Calibri,Carlito,"Noto Sans Bengali",Arial,sans-serif}
.slide{position:relative;overflow:hidden;width:${fixed.width}px;height:${fixed.height}px;break-after:page}.slide:last-child{break-after:auto}
@media screen{.slide{margin-bottom:24px;box-shadow:0 3px 10px rgb(26 25 46/.15)}}`
    : `@page{size:${paperName} ${sideways ? "landscape" : "portrait"};margin:${MARGIN}mm}
*{print-color-adjust:exact;-webkit-print-color-adjust:exact}
@media screen{html{background:#fff}body{box-sizing:content-box!important;width:${room}px!important;max-width:none!important;margin:0!important;padding:${edge}px!important}}
@media print{body{width:auto!important;margin:0!important;padding:0!important}html{zoom:1!important}}
body{zoom:${size / 100}}`);

  /** Makes the whole width visible on small screens, and shrinks tables that are wider than the paper. */
  const fit = () => {
    const inside = frame.current?.contentDocument;
    if (!inside) return;
    const free = frame.current!.clientWidth;
    inside.querySelectorAll<HTMLElement>("[data-fit]").forEach((element) => {
      element.style.zoom = "1";
      element.style.zoom = `${Math.min(1, (room / (size / 100)) / Math.max(1, element.scrollWidth))}`;
    });
    inside.documentElement.style.zoom = `${Math.min(1, free / (room + edge * 2))}`;
  };

  const print = () => {
    const inside = frame.current?.contentWindow;
    if (!inside) return;
    // Browsers suggest the title of the page as the name of the PDF.
    const before = document.title;
    const wanted = safeFileName(opened.name, "document", "");
    document.title = wanted;
    inside.document.title = wanted;
    try {
      inside.focus();
      inside.print();
      setPrinted(true);
      countUse(owner, tool.href);
    } catch (error) {
      console.error(error);
      setErrors(["The print window couldn't be opened. Try another browser, such as Chrome, Edge or Firefox."]);
    } finally {
      setTimeout(() => { document.title = before; }, 1000);
    }
  };

  const settings = (
    <>
      {!fixed && (
        <div className="flex flex-col gap-5">
          <PanelTitle>Paper</PanelTitle>
          <Choices label="Size" value={paper} onChange={setPaper} columns={2} options={[{ value: "a4", label: "A4" }, { value: "letter", label: "US Letter" }]} />
          <Choices
            label="Direction" value={sideways ? "sideways" : "upright"} onChange={(value) => setSideways(value === "sideways")} columns={2}
            options={[{ value: "upright", label: "Upright" }, { value: "sideways", label: "Sideways" }]}
          />
          <Slider label="Size of everything" value={size} min={50} max={150} onChange={setSize} suffix="%" />
        </div>
      )}
      <div>
        <PanelTitle>Your new PDF</PanelTitle>
        <div className="mt-3"><FileNameField value={opened.name} onChange={opened.setName} /></div>
        {facts.length > 0 && <dl className="mt-3">{facts.map(({ label, value }) => <Fact key={label} label={label}>{value}</Fact>)}</dl>}
      </div>
      <div className="rounded-xl bg-tint p-3.5 text-[15px] leading-snug">
        <p className="font-semibold">Your browser writes the PDF</p>
        <p className="mt-1">In the print window, choose <strong className="font-semibold">Save as PDF</strong> as the printer. On a phone, share the preview and save it to your files.</p>
      </div>
      <Tip icon={Info}>{note ?? tip}</Tip>
      <Button onClick={opened.close} className="self-start md:hidden">Use another file</Button>
    </>
  );

  return (
    <WorkArea
      tool={tool} settings={settings} saving={false}
      actions={(
        <ActionBar name={file.name} detail={<span className="max-md:hidden">{printed ? "Choose Save as PDF in the print window" : "Your original file does not change"}</span>}>
          <Button kind="bar-quiet" onClick={opened.close} className={secondAction}>Use another file</Button>
          <SaveButton icon={Printer} saving={false} progress={null} onClick={print}>Save as PDF</SaveButton>
        </ActionBar>
      )}
    >
      <section aria-label="Preview" className="flex min-w-0 flex-1 flex-col bg-canvas">
        {errors.length > 0 && <div className="flex-none px-4 pt-4 lg:px-7"><Notice messages={errors} onClose={() => setErrors([])} /></div>}
        <div className="flex min-h-0 flex-1 justify-center p-3 lg:p-6">
          <iframe
            key={style} ref={frame} title="Preview of the PDF" sandbox="allow-same-origin allow-modals" srcDoc={prepare(content.html, style)} onLoad={fit}
            className={`h-full w-full rounded-[3px] ${fixed ? "" : "bg-white shadow-card"}`} style={{ maxWidth: room + edge * 2 + 16 }}
          />
        </div>
      </section>
    </WorkArea>
  );
}
