import { ArrowLeft, ArrowRight, Camera, Download, ImagePlus, LoaderCircle, Trash2 } from "lucide-react";
import { useState } from "react";
import { useDropzone } from "react-dropzone";
import Button, { buttonClass } from "../ui/Button";
import { Choices } from "../ui/Controls";
import FileNameField from "../ui/FileNameField";
import Notice from "../ui/Notice";
import FinishedView from "./FinishedView";
import ToolStart, { type ToolStartProps } from "./ToolStart";
import { ActionBar, CanvasBar, Fact, PageToolButton, PanelTitle, SaveButton, WorkArea, secondAction, type History } from "./Workspace";
import { FILE_KINDS } from "../../lib/fileKinds";
import { endingOf } from "../../lib/images/picture.ts";
import { count, formatSize, safeFileName, withoutEnding } from "../../lib/pageOrder";
import { useConverted, type Made } from "../../lib/useConverted";
import { useImages, type Picture } from "../../lib/useImages";
import { useSavedFile } from "../../lib/useSavedFile";
import { useSize } from "../../lib/useSize";
import { zipFiles } from "../../lib/zipFiles";

type ImageToolProps = Pick<ToolStartProps, "tool" | "intro" | "steps" | "questions" | "next"> & {
  /** What can be added, such as "JPG, PNG or WebP". */
  kinds: string;
  settings: (image: Picture, all: { images: Picture[]; made?: Made; /** The size of several pictures together, once all are made. */ total?: { before: number; after: number } }) => React.ReactNode;
  /** What the new picture depends on. */
  keyOf: (image: Picture) => string;
  convert: (image: Picture) => Promise<Blob>;
  /** Added to the names of the new files. */
  suffix?: string;
  /** Shows the original picture with this on top, instead of the new picture. */
  overlay?: (image: Picture) => React.ReactNode;
  /** Lets the person look at the original and the new picture in turn. Words for both can be given. */
  compare?: boolean | { original: string; new: string };
  /** Puts all new pictures into one file, in an order the person can change. */
  combine?: { kind: string; ending: string; make: (pictures: File[]) => Promise<Blob | Uint8Array> };
  /** Offers the camera of a phone. */
  camera?: boolean;
  /** Also saves the shown picture alone when there are several. */
  single?: boolean;
  history?: History;
  /** Something to know about the finished files. */
  note?: React.ReactNode;
  onClose?: () => void;
};

/** See-through places show as squares. */
const SQUARES = "bg-[conic-gradient(#d9dee3_25%,#fff_0_50%,#d9dee3_0_75%,#fff_0)] bg-size-[18px_18px]";

/** A whole tool that changes one or more pictures: add them, see the real result, save. */
export default function ImageTool({ tool, intro, steps, questions, next, kinds, settings, keyOf, convert, suffix = "", overlay, compare = false, combine, camera = false, single = false, history, note, onClose }: ImageToolProps) {
  const pictures = useImages(kinds);
  const { images, current, show, add, opening, errors, setErrors } = pictures;
  const { madeOf, latestOf, problemOf, finish } = useConverted(images, current, keyOf, convert);
  const saved = useSavedFile(setErrors);
  const [measure, stage] = useSize<HTMLDivElement>();
  const [shown, setShown] = useState<"new" | "original">(overlay ? "original" : "new");
  const [typedName, setTypedName] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [savedCount, setSavedCount] = useState(0);
  const accept = FILE_KINDS[tool.opens ?? "images"];
  const { getRootProps, getInputProps, open: chooseFiles, isDragActive } = useDropzone({
    accept, noClick: true, noKeyboard: true, disabled: opening !== null || saved.saving,
    onDrop: (accepted, rejected) => void add(accepted, rejected.map(({ file }) => file)),
  });

  const close = () => {
    pictures.close();
    saved.clear();
    setTypedName(null);
    setShown(overlay ? "original" : "new");
    onClose?.();
  };

  const takePhoto = camera && (
    <label className={`${buttonClass("secondary", "cursor-pointer")} has-focus-visible:outline-3 has-focus-visible:outline-offset-2 pointer-fine:hidden`}>
      <Camera aria-hidden className="size-[18px]" />Take a photo
      <input
        type="file" accept="image/*" capture="environment" className="sr-only" disabled={opening !== null}
        onChange={(event) => { void add([...event.target.files ?? []]); event.target.value = ""; }}
      />
    </label>
  );

  if (!current) {
    return (
      <ToolStart
        {...{ tool, intro, steps, questions, next }}
        upload={{ title: "Drop your pictures here", description: `Choose one or more ${kinds} files.`, multiple: true, accept, opening, errors, onFiles: add, onCancel: close }}
      >
        {takePhoto}
      </ToolStart>
    );
  }

  const several = images.length > 1;
  const name = typedName ?? (several ? "pictures" : withoutEnding(images[0].file.name)) + suffix;
  const words = count(images.length, "picture");
  if (saved.finished) {
    const zipped = savedCount > 1 && !combine;
    return (
      <FinishedView
        tool={tool} {...saved.finished} kind={combine?.kind ?? (zipped ? "ZIP file" : "picture")} fileName={fileName} contents={count(savedCount, "picture")}
        pages={[]} backLabel="Back to the pictures" onBack={saved.clear} onNewFile={close}
      >
        {zipped && <p className="text-muted">Open the ZIP file to get your pictures.</p>}
        {note}
      </FinishedView>
    );
  }

  const before = images.reduce((sum, image) => sum + image.file.size, 0);
  const made = images.map(madeOf);
  const done = made.filter((result) => result !== undefined).length;
  const after = made.reduce((sum, result) => sum + (result?.blob.size ?? 0), 0);
  const problems = images.flatMap((image) => problemOf(image) ?? []);
  const currentMade = madeOf(current);
  const latest = latestOf(current);
  const original = (overlay !== undefined && !compare) || shown === "original" || !latest;
  const picture = original ? current : latest;
  const scale = Math.min((stage.width - 32) / picture.width, (stage.height - 32) / picture.height, Math.max(1, 240 / Math.max(picture.width, picture.height)));
  const working = !currentMade && !problemOf(current);

  const save = (chosen = images) => saved.save(async (report) => {
    setSavedCount(chosen.length);
    const all = await finish(report, chosen);
    const failed = all.flatMap(({ image, result }) => ("problem" in result ? [`${image.file.name}: ${result.problem}`] : []));
    if (failed.length) {
      setErrors(failed);
      return null;
    }
    const files = all.flatMap(({ image, result }) => ("blob" in result ? [{ name: `${withoutEnding(image.file.name)}${suffix}${endingOf(result.blob)}`, data: result.blob }] : []));
    if (combine) {
      setFileName(safeFileName(name, "pictures", combine.ending));
      return combine.make(files.map((file) => new File([file.data], file.name, { type: file.data.type })));
    }
    if (files.length === 1) {
      setFileName(several ? files[0].name : safeFileName(name, "picture", endingOf(files[0].data)));
      return files[0].data;
    }
    setFileName(safeFileName(name, "pictures", ".zip"));
    return zipFiles(files);
  });

  const strip = "size-16 flex-none overflow-hidden rounded-[10px] border-2 lg:h-[68px] lg:w-[84px]";
  return (
    <WorkArea
      tool={tool} history={history} saving={saved.saving} settingsBelow
      settings={(
        <>
          {settings(current, { images, made: currentMade, total: several && done === images.length ? { before, after } : undefined })}
          <div>
            <PanelTitle>{combine ? `Your new ${combine.kind}` : several ? "Your new pictures" : "Your new picture"}</PanelTitle>
            <div className="mt-3"><FileNameField value={name} onChange={setTypedName} extension={combine ? combine.ending : several ? ".zip" : currentMade ? endingOf(currentMade.blob) : ""} /></div>
            <dl className="mt-3">
              <Fact label="This picture">{currentMade ? `${currentMade.width} × ${currentMade.height}` : `${current.width} × ${current.height}`}</Fact>
              <Fact label="File">{formatSize(current.file.size)} {currentMade && <>to {formatSize(currentMade.blob.size)}</>}</Fact>
            </dl>
            {single && several && (
              <Button icon={Download} className="mt-4 w-full" disabled={!currentMade} onClick={() => void save([current])}>Save only this picture</Button>
            )}
          </div>
          <Button onClick={close} className="self-start md:hidden">Start over</Button>
        </>
      )}
      actions={(
        <ActionBar
          name={done === images.length ? `${words}, ${formatSize(after)}` : words}
          detail={problems.length ? `${count(problems.length, "picture")} can't be saved` : done < images.length ? `Making ${done + 1} of ${images.length}` : `Was ${formatSize(before)}`}
        >
          <Button kind="bar-quiet" onClick={close} disabled={saved.saving} className={secondAction}>Start over</Button>
          <SaveButton saving={saved.saving} progress={saved.progress} unit="Picture" disabled={opening !== null || problems.length > 0} onClick={() => void save()}>
            {combine ? `Save ${combine.kind}` : several ? `Save ${words}` : "Save picture"}
          </SaveButton>
        </ActionBar>
      )}
    >
      <section aria-label="Pictures" className="flex min-w-0 flex-1 bg-canvas max-md:flex-none">
        <div {...getRootProps({ role: "region", "aria-label": "Drop more pictures here" })} className="relative flex min-w-0 flex-1 flex-col">
          <input {...getInputProps({ "aria-label": "Add pictures" })} />
          {errors.length > 0 && <div className="flex-none px-4 pt-4 lg:px-7"><Notice messages={errors} onClose={() => setErrors([])} /></div>}
          <CanvasBar>
            <span className="min-w-0 flex-1 truncate font-semibold">{current.file.name}</span>
            {compare && (
              <div className="w-44 flex-none">
                <Choices label="Shown" hideLabel columns={2} value={shown} onChange={setShown} options={[{ value: "original", label: compare === true ? "Before" : compare.original }, { value: "new", label: compare === true ? "After" : compare.new }]} />
              </div>
            )}
            {combine && several && (
              <>
                <PageToolButton crowded icon={ArrowLeft} label="Earlier" disabled={current === images[0]} onClick={() => pictures.move(current.id, "earlier")} />
                <PageToolButton crowded icon={ArrowRight} label="Later" disabled={current === images.at(-1)} onClick={() => pictures.move(current.id, "later")} />
              </>
            )}
            <PageToolButton crowded={combine !== undefined} icon={Trash2} label="Remove" onClick={() => pictures.remove(current.id)} />
          </CanvasBar>
          <div ref={measure} className="relative grid min-h-0 flex-1 place-items-center max-md:h-[90vw] max-md:max-h-[60dvh] max-md:flex-none">
            {stage.width > 0 && (
              <div className={`relative shadow-card ${SQUARES}`} style={{ width: picture.width * scale, height: picture.height * scale }}>
                {/* eslint-disable-next-line @next/next/no-img-element -- a local picture, not a web image */}
                <img src={original ? current.url : latest!.url} alt={original ? "Original picture" : "New picture"} draggable={false} className="block size-full" />
                {original && overlay?.(current)}
              </div>
            )}
            <span role="status" className="pointer-events-none absolute bottom-5 flex items-center gap-2 rounded-lg bg-tip px-3 py-1.5 font-semibold text-on-tip empty:hidden">
              {problemOf(current) ?? (working ? <><LoaderCircle aria-hidden className="size-4 animate-spin" />Making it</> : !(original && overlay) && `${picture.width} × ${picture.height}`)}
            </span>
          </div>
          <ul aria-label="All pictures" className="mx-auto flex max-w-full flex-none gap-3 overflow-x-auto px-4 pb-5 pt-4">
            {images.map((image, index) => (
              <li key={image.id}>
                <button
                  type="button" aria-pressed={image === current} aria-label={`Show picture ${index + 1}, ${image.file.name}`} title={image.file.name} onClick={() => show(image.id)}
                  className={`${strip} ${problemOf(image) ? "border-danger" : "border-transparent"} bg-surface aria-pressed:border-brand aria-pressed:ring-1 aria-pressed:ring-brand`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- a local picture, not a web image */}
                  <img src={image.thumbnail} alt="" className="size-full object-cover" />
                </button>
              </li>
            ))}
            <li>
              <button type="button" aria-label="Add pictures" title="Add pictures" disabled={opening !== null} onClick={chooseFiles} className={`${strip} grid place-items-center border-dashed border-control hover:bg-tint`}>
                {opening ? <LoaderCircle aria-hidden className="size-5 animate-spin" /> : <ImagePlus aria-hidden className="size-5" />}
              </button>
            </li>
          </ul>
          {takePhoto && <div className="flex flex-none justify-center pb-5 pointer-fine:hidden">{takePhoto}</div>}
          {isDragActive && (
            <div className="absolute inset-3 z-30 grid place-items-center rounded-2xl border-2 border-brand bg-tint font-display text-3xl font-semibold">Let go to add these pictures</div>
          )}
        </div>
      </section>
    </WorkArea>
  );
}
