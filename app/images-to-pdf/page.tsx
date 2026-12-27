"use client";

import { ArrowLeft, ArrowRight, ImagePlus, ListChecks, LoaderCircle, Move, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { useDropzone } from "react-dropzone";
import Button from "../components/ui/Button";
import { Choices } from "../components/ui/Controls";
import FileNameField from "../components/ui/FileNameField";
import Notice from "../components/ui/Notice";
import FinishedView from "../components/workspace/FinishedView";
import PageGrid from "../components/workspace/PageGrid";
import ToolStart from "../components/workspace/ToolStart";
import { ActionBar, Fact, PageToolButton, PageTools, PanelTitle, SaveButton, Tip, WorkArea, secondAction } from "../components/workspace/Workspace";
import { PICTURE_FAILED, previewPicture } from "../lib/browser";
import { isPicture, useHandedFiles } from "../lib/handedFiles";
import { count, moveItems, safeFileName, stepItems, type Step } from "../lib/pageOrder";
import { placePicture, type ImagePageOptions } from "../lib/pdf/images.ts";
import { PictureError, picturesToPdf } from "../lib/pdf/pictures.ts";
import { describeError } from "../lib/pdfErrors";
import type { PagePreview } from "../lib/pdfjs";
import { findTool } from "../lib/tools";
import { useHistory } from "../lib/useHistory";
import { useSavedFile, type Report } from "../lib/useSavedFile";
import { useSelection } from "../lib/useSelection";

const TOOL = findTool("/images-to-pdf");
const STEPS = [
  { title: "Choose pictures", text: "Pick JPG or PNG files, or drop them on the page." },
  { title: "Put them in order", text: "Drag them into place, and choose the size of the page." },
  { title: "Save", text: "You get one PDF, or a PDF for each picture." },
];
const QUESTIONS = [
  { title: "Are my pictures uploaded?", text: "No. The tool runs in your browser, so the pictures stay on your device." },
  { title: "Do they lose quality?", text: "No. Your pictures go into the PDF with all their pixels." },
  { title: "Which pictures work?", text: "JPG and PNG. Save other kinds, such as HEIC, as a JPG first." },
];
const PICTURES = { "image/png": [".png"], "image/jpeg": [".jpg", ".jpeg"] };
const MARGIN = 36;
/** An empty sheet of paper, one white pixel. */
const PAPER = "data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACwAAAAAAQABAAACAkQBADs=";

type Picture = { id: string; file: File; preview: PagePreview };

export default function ImagesToPdfPage() {
  const history = useHistory<Picture[]>([]);
  const pictures = history.value;
  const { selected, toggle, select } = useSelection(pictures.map((picture) => picture.id));
  const [separate, setSeparate] = useState(false);
  const [pageSize, setPageSize] = useState<ImagePageOptions["pageSize"]>("a4");
  const [orientation, setOrientation] = useState<ImagePageOptions["orientation"]>("portrait");
  const [name, setName] = useState("pictures");
  const [opening, setOpening] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const saved = useSavedFile(setErrors);
  const [started, setStarted] = useState(false);
  // Goes up when everything is closed, so pictures that are still opening are dropped.
  const session = useRef(0);

  const startOver = () => {
    session.current++;
    history.reset([]);
    setStarted(false);
    setOpening(null);
    setErrors([]);
    select([]);
    saved.clear();
  };

  const add = async (files: File[], rejected: File[] = []) => {
    const mine = session.current;
    const problems = rejected.map((file) => `${file.name} was not added. Choose a PNG or JPG picture.`);
    const added: Picture[] = [];
    setErrors([]);
    for (const file of files) {
      setOpening(file.name);
      try {
        added.push({ id: crypto.randomUUID(), file, preview: await previewPicture(file) });
      } catch (error) {
        problems.push(`${file.name} was not added. ${describeError(error, PICTURE_FAILED)}`);
      }
      if (mine !== session.current) return;
    }
    setOpening(null);
    setErrors(problems);
    if (added.length === 0) return;
    if (started) history.change((prev) => [...prev, ...added]);
    else history.reset(added);
    setStarted(true);
  };

  useHandedFiles((files) => void add(files.filter(isPicture)));

  const { getRootProps, getInputProps, open: chooseFiles, isDragActive } = useDropzone({
    accept: PICTURES, noClick: true, noKeyboard: true, disabled: opening !== null || saved.saving,
    onDrop: (accepted, rejected) => void add(accepted, rejected.map(({ file }) => file)),
  });

  if (!started) {
    return (
      <ToolStart
        tool={TOOL} intro="Turn photos and scans into one PDF." steps={STEPS} questions={QUESTIONS}
        next={["/merge", "/compress", "/page-numbers", "/pdf-to-jpg"]}
        upload={{
          title: "Drop your pictures here", description: "Choose one or more. You put them in order next.", multiple: true, accept: PICTURES,
          opening, errors, onFiles: add, onCancel: startOver,
        }}
      />
    );
  }

  const options: ImagePageOptions = { pageSize, orientation, margin: MARGIN };
  /** The page as it will be saved: its shape, and the picture on it. */
  const pageOf = ({ preview }: Picture) => {
    const { page, picture } = placePicture(preview, options);
    return {
      preview: { ...page, url: PAPER },
      overlay: (
        // eslint-disable-next-line @next/next/no-img-element -- a local picture, not a web image
        <img
          src={preview.url} alt="" draggable={false} className="absolute max-w-none"
          style={{
            left: `${(picture.x / page.width) * 100}%`, top: `${(picture.y / page.height) * 100}%`,
            width: `${(picture.width / page.width) * 100}%`, height: `${(picture.height / page.height) * 100}%`,
          }}
        />
      ),
    };
  };
  const zipped = separate && pictures.length > 1;
  const extension = zipped ? ".zip" : ".pdf";
  const fileName = safeFileName(name, "pictures", extension);

  if (saved.finished) {
    return (
      <FinishedView
        tool={TOOL} {...saved.finished} kind={zipped ? "ZIP file" : "PDF"} fileName={fileName}
        contents={zipped ? count(pictures.length, "PDF") : count(pictures.length, "page")}
        pages={pictures.slice(0, 3).map(pageOf)} backLabel="Back to pictures" onBack={saved.clear} onNewFile={startOver}
      >
        {zipped && <p className="text-muted">Open the ZIP file to get your PDFs.</p>}
      </FinishedView>
    );
  }

  const makeFile = async (report: Report) => {
    const total = pictures.length;
    const files = pictures.map(({ file }) => ({ name: file.name, bytes: async () => new Uint8Array(await file.arrayBuffer()) }));
    try {
      if (!zipped) return await picturesToPdf(files, options, (done) => report(done, total));
      const { default: JSZip } = await import("jszip");
      const zip = new JSZip();
      for (const [index, file] of files.entries()) {
        report(index + 1, total);
        // The number keeps the order, and keeps two pictures with one name apart.
        zip.file(`${index + 1}-${file.name.replace(/\.[^.]+$/, "")}.pdf`, await picturesToPdf([file], options));
      }
      return await zip.generateAsync({ type: "blob" });
    } catch (error) {
      if (!(error instanceof PictureError)) throw error;
      console.error(error);
      setErrors([`${error.fileName}: ${PICTURE_FAILED}`]);
      return null;
    }
  };

  const step = (ids: string[], where: Step) => history.change((prev) => stepItems(prev, ids, where));
  const groupOf = (id: string) => (selected.includes(id) ? selected : [id]);
  const allSelected = pictures.length > 0 && selected.length === pictures.length;

  const settings = (
    <>
      <div className="flex flex-col gap-5">
        <PanelTitle>Pages</PanelTitle>
        <Choices
          label="Page size" value={pageSize} onChange={setPageSize} columns={3}
          options={[{ value: "a4", label: "A4" }, { value: "letter", label: "US Letter" }, { value: "fit", label: "Picture" }]}
        />
        {pageSize === "fit"
          ? <p className="-mt-2 text-sm text-muted">Each page is as large as its picture, without a white edge.</p>
          : (
            <Choices
              label="Direction" value={orientation} onChange={setOrientation} columns={2}
              options={[{ value: "portrait", label: "Upright" }, { value: "landscape", label: "Sideways" }]}
            />
          )}
      </div>
      <div>
        <PanelTitle>{zipped ? "Your new PDFs" : "Your new PDF"}</PanelTitle>
        <div className="mt-3">
          <Choices
            label="Make" hideLabel value={separate ? "separate" : "one"} onChange={(value) => setSeparate(value === "separate")}
            options={[
              { value: "one", label: "One PDF", hint: "Each picture gets its own page." },
              { value: "separate", label: "A PDF for each picture", hint: "They come together in a ZIP file." },
            ]}
          />
        </div>
        <div className="mt-5"><FileNameField value={name} onChange={setName} extension={extension} /></div>
        <dl className="mt-3">
          <Fact label="Pictures">{pictures.length}</Fact>
          <Fact label="Saved as">{zipped ? "PDFs in a ZIP" : "One PDF"}</Fact>
        </dl>
      </div>
      <Tip icon={Move}>Drag a picture to move it, or use the arrow keys with Alt.</Tip>
      <Button onClick={startOver} className="self-start md:hidden">Start over</Button>
    </>
  );

  return (
    <WorkArea
      tool={TOOL} history={history} settings={settings} saving={saved.saving}
      actions={(
        <ActionBar
          name={zipped ? `${pictures.length} PDFs, one for each picture` : `${count(pictures.length, "picture")} in one PDF`}
          detail={pictures.length ? <span className="max-md:hidden">Your pictures do not change</span> : "Add at least one picture"}
        >
          <Button kind="bar-quiet" onClick={startOver} disabled={saved.saving} className={secondAction}>Start over</Button>
          <SaveButton saving={saved.saving} progress={saved.progress} disabled={pictures.length === 0 || opening !== null} onClick={() => saved.save(makeFile)}>
            {zipped ? `Save ${pictures.length} PDFs` : "Save PDF"}
          </SaveButton>
        </ActionBar>
      )}
    >
      <section aria-label="Pictures" className="flex min-w-0 flex-1 bg-canvas">
        <div {...getRootProps({ role: "region", "aria-label": "Drop more pictures here" })} className="relative flex min-w-0 flex-1 flex-col">
          <input {...getInputProps({ "aria-label": "Add pictures" })} />
          {errors.length > 0 && <div className="flex-none px-4 pt-4 lg:px-7"><Notice messages={errors} onClose={() => setErrors([])} /></div>}
          <PageTools label="Pictures" title={selected.length ? `${selected.length} selected` : count(pictures.length, "picture")}>
            <PageToolButton icon={ArrowLeft} label="Earlier" disabled={!selected.length} onClick={() => step(selected, "earlier")} />
            <PageToolButton icon={ArrowRight} label="Later" disabled={!selected.length} onClick={() => step(selected, "later")} />
            <PageToolButton
              icon={Trash2} label="Remove" disabled={!selected.length}
              onClick={() => history.change((prev) => prev.filter((picture) => !selected.includes(picture.id)))}
            />
            <PageToolButton
              icon={ListChecks} label={allSelected ? "Select none" : "Select all"} disabled={pictures.length === 0}
              onClick={() => select(allSelected ? [] : pictures.map((picture) => picture.id))}
            />
            <PageToolButton icon={opening ? LoaderCircle : ImagePlus} label={opening ? "Opening" : "Add pictures"} disabled={opening !== null} onClick={chooseFiles} />
          </PageTools>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-8 pt-3 lg:px-7">
            {pictures.length === 0 && <p className="pt-16 text-center text-muted">No pictures left. Add some, or undo your last change.</p>}
            <PageGrid
              label="Pages in the new file" className="grid-cols-2 gap-[18px] md:grid-cols-3 lg:grid-cols-[repeat(auto-fill,minmax(180px,1fr))] lg:gap-6"
              pages={pictures.map((picture, index) => ({
                ...pageOf(picture), id: picture.id, selected: selected.includes(picture.id),
                label: `${index + 1} ${picture.file.name}`,
                caption: <>{index + 1}{" "}<span className="min-w-0 flex-1 truncate text-left font-normal text-muted">{picture.file.name}</span></>,
              }))}
              onToggle={toggle}
              move={{
                group: groupOf,
                onDrop: (id, overId) => history.change((prev) => moveItems(prev, groupOf(id), id, overId)),
                onStep: (id, where) => step(groupOf(id), where),
              }}
            />
          </div>
          {isDragActive && (
            <div className="absolute inset-3 z-30 grid place-items-center rounded-2xl border-2 border-brand bg-tint font-display text-3xl font-semibold">
              Let go to add these pictures
            </div>
          )}
        </div>
      </section>
    </WorkArea>
  );
}
