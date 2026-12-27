"use client";

import { ArrowLeft, ArrowRight, FilePlus2, FileText, LoaderCircle, Trash2, X } from "lucide-react";
import { useRef, useState } from "react";
import { useDropzone } from "react-dropzone";
import Button, { IconButton } from "../components/ui/Button";
import { Choices } from "../components/ui/Controls";
import FileNameField from "../components/ui/FileNameField";
import Notice from "../components/ui/Notice";
import FinishedView from "../components/workspace/FinishedView";
import PageGrid from "../components/workspace/PageGrid";
import UploadArea from "../components/workspace/UploadArea";
import { ActionBar, CanvasBar, FloatingTools, HistoryButtons, PanelTitle, SaveButton, WorkArea, Workspace, secondAction } from "../components/workspace/Workspace";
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
const PICTURES = { "image/png": [".png"], "image/jpeg": [".jpg", ".jpeg"] };
const MARGIN = 36;
/** An empty sheet of paper, one white pixel. */
const PAPER = "data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACwAAAAAAQABAAACAkQBADs=";

const toolButton = "px-3 max-sm:[&>svg]:hidden";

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
      <Workspace tool={TOOL}>
        <UploadArea
          title="Drop pictures to combine" description="Turn JPG and PNG pictures into one PDF, or a PDF for each." multiple accept={PICTURES}
          opening={opening} errors={errors} onFiles={add} onCancel={startOver}
        />
      </Workspace>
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
      <Workspace tool={TOOL}>
        <FinishedView
          tool={TOOL} {...saved.finished} kind={zipped ? "ZIP file" : "PDF"} fileName={fileName}
          contents={zipped ? count(pictures.length, "PDF") : count(pictures.length, "page")}
          pages={pictures.slice(0, 3).map(pageOf)} backLabel="Back to pictures" onBack={saved.clear} onNewFile={startOver}
        >
          {zipped && <p className="text-muted">Open the ZIP file to get your PDFs.</p>}
        </FinishedView>
      </Workspace>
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
      <PanelTitle>New file</PanelTitle>
      <Choices
        label="Make" value={separate ? "separate" : "one"} onChange={(value) => setSeparate(value === "separate")}
        options={[
          { value: "one", label: "One PDF", hint: "Each picture gets its own page." },
          { value: "separate", label: "A PDF for each picture", hint: "They come together in a ZIP file." },
        ]}
      />
      <Choices
        label="Page size" value={pageSize} onChange={setPageSize} columns={3}
        options={[{ value: "a4", label: "A4" }, { value: "letter", label: "US Letter" }, { value: "fit", label: "Picture" }]}
      />
      {pageSize !== "fit" && (
        <Choices
          label="Direction" value={orientation} onChange={setOrientation} columns={2}
          options={[{ value: "portrait", label: "Upright" }, { value: "landscape", label: "Sideways" }]}
        />
      )}
      <FileNameField value={name} onChange={setName} extension={extension} />
      <Button onClick={startOver} className="self-start lg:hidden">Start over</Button>
    </>
  );

  return (
    <WorkArea
      tool={TOOL} history={history} settings={settings} saving={saved.saving}
      actions={(
        <ActionBar name={fileName} detail={pictures.length ? count(pictures.length, "picture") : "Add at least one picture"}>
          <Button kind="bar-quiet" onClick={startOver} disabled={saved.saving} className={secondAction}>Start over</Button>
          <SaveButton icon={FileText} saving={saved.saving} progress={saved.progress} disabled={pictures.length === 0 || opening !== null} onClick={() => saved.save(makeFile)}>
            {zipped ? `Make ${pictures.length} PDFs` : "Make PDF"}
          </SaveButton>
        </ActionBar>
      )}
    >
      <section aria-label="Pictures" className="flex min-w-0 flex-1 bg-canvas">
        <div {...getRootProps()} className="relative flex min-w-0 flex-1 flex-col">
          <input {...getInputProps({ "aria-label": "Add pictures" })} />
          <CanvasBar>
            <PanelTitle>{selected.length ? `${count(selected.length, "picture")} selected` : "Pages in the new file"}</PanelTitle>
            <span className="flex-1" />
            {pictures.length > 0 && (
              <Button kind="quiet" className="px-3 max-lg:hidden" onClick={() => select(allSelected ? [] : pictures.map((picture) => picture.id))}>
                {allSelected ? "Select none" : "Select all"}
              </Button>
            )}
            <HistoryButtons history={history} className="max-lg:hidden" />
            <Button icon={opening ? LoaderCircle : FilePlus2} disabled={opening !== null} onClick={chooseFiles} className="max-lg:px-3">{opening ? "Opening" : "Add pictures"}</Button>
          </CanvasBar>
          {errors.length > 0 && <div className="px-4 pb-3 lg:px-6"><Notice messages={errors} onClose={() => setErrors([])} /></div>}
          <div className={`min-h-0 flex-1 overflow-y-auto px-4 pt-2 lg:px-7 ${selected.length ? "pb-28" : "pb-8"}`}>
            {pictures.length === 0 && <p className="pt-16 text-center text-muted">No pictures left. Add some, or undo your last change.</p>}
            <PageGrid
              label="Pages in the new file" className="grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-4 lg:grid-cols-[repeat(auto-fill,minmax(170px,1fr))] lg:gap-6"
              pages={pictures.map((picture, index) => ({
                ...pageOf(picture), id: picture.id, selected: selected.includes(picture.id),
                label: `${index + 1} ${picture.file.name}`,
                caption: <>{index + 1}{" "}<span className="max-w-16 truncate lg:max-w-28 font-normal text-muted">{picture.file.name}</span></>,
              }))}
              onToggle={toggle}
              move={{
                group: groupOf,
                onDrop: (id, overId) => history.change((prev) => moveItems(prev, groupOf(id), id, overId)),
                onStep: (id, where) => step(groupOf(id), where),
              }}
            />
          </div>
          {selected.length > 0 && (
            <div className="pointer-events-none absolute inset-x-3 bottom-4 flex justify-center">
              <FloatingTools label="Selected pictures">
                <Button kind="quiet" icon={ArrowLeft} className={toolButton} onClick={() => step(selected, "earlier")}>Earlier</Button>
                <Button kind="quiet" icon={ArrowRight} className={toolButton} onClick={() => step(selected, "later")}>Later</Button>
                <Button kind="quiet" icon={Trash2} className={toolButton} onClick={() => history.change((prev) => prev.filter((picture) => !selected.includes(picture.id)))}>Remove</Button>
                <IconButton label="Clear selection" icon={X} onClick={() => select([])} />
              </FloatingTools>
            </div>
          )}
          {isDragActive && (
            <div className="absolute inset-3 z-30 grid place-items-center rounded-2xl border-2 border-brand bg-tint font-heading text-3xl font-bold">
              Let go to add these pictures
            </div>
          )}
        </div>
      </section>
    </WorkArea>
  );
}
