import Image from "next/image";
import { useDropzone, type Accept } from "react-dropzone";
import { LoaderCircle, Upload } from "lucide-react";
import Button from "../ui/Button";
import DropPanel from "../ui/DropPanel";
import Notice from "../ui/Notice";
import { FILE_KINDS } from "../../lib/fileKinds";
import cover from "../../samples/cover.webp";
import schedule from "../../samples/schedule.webp";
import terms from "../../samples/terms.webp";

export type UploadAreaProps = {
  title: string;
  description: string;
  multiple?: boolean;
  accept?: Accept;
  /** The file being opened, if any. */
  opening: string | null;
  errors: string[];
  /** `rejected` are files of the wrong kind. */
  onFiles: (files: File[], rejected: File[]) => void;
  onCancel: () => void;
  /** Shown beside the words instead of sample pages. */
  art?: React.ReactNode;
};

export const PDF_ONLY = FILE_KINDS.pdf;

// Invented sample pages, spread out like a hand of cards.
const FAN = [
  { src: terms, className: "left-0 top-[34px] w-[148px] -rotate-9" },
  { src: schedule, className: "left-[220px] top-[30px] w-[148px] rotate-8" },
  { src: cover, className: "left-[108px] top-1.5 w-[164px]" },
];

/** The panel to drop files on. */
export function UploadPanel({ title, description, multiple = false, accept = PDF_ONLY, opening, errors, onFiles, onCancel, art }: UploadAreaProps) {
  const { getRootProps, getInputProps, open, isDragActive } = useDropzone({
    accept,
    noClick: true,
    noKeyboard: true,
    disabled: opening !== null,
    onDrop: (accepted, rejected) => {
      // A tool for one file uses the first one when several are dropped.
      const usable = multiple ? accepted : accepted.slice(0, 1);
      onFiles(usable, rejected.map(({ file }) => file));
    },
  });
  const heading = "font-display text-[28px] font-semibold leading-tight tracking-tight lg:text-[34px]";

  return (
    <div {...getRootProps()} className="w-full">
      <input {...getInputProps({ multiple, "aria-label": title })} />
      {errors.length > 0 && <div className="mb-4"><Notice messages={errors} /></div>}
      <DropPanel active={isDragActive} className="flex flex-col items-center gap-6 overflow-hidden px-5 py-12 max-md:text-center md:flex-row md:gap-8 md:p-10 lg:gap-12 lg:px-20 lg:py-20">
        <div className="w-full min-w-0 flex-1">
          {opening ? (
            <div role="status">
              <h2 className={`flex items-center gap-3 max-md:justify-center ${heading}`}><LoaderCircle aria-hidden className="size-8 flex-none animate-spin" />Opening your file</h2>
              <p className="mt-2 break-words text-[17px] text-bar-soft">{opening}</p>
            </div>
          ) : (
            <>
              <h2 className={`text-balance ${heading}`}>{isDragActive ? "Let go to open" : title}</h2>
              <p className="mt-3 text-balance text-lg text-bar-soft">{description}</p>
            </>
          )}
          <div className="mt-8">
            {opening
              ? <Button kind="bar-quiet" onClick={onCancel} className="min-h-14 px-6 text-lg! max-md:w-full">Cancel</Button>
              : <Button kind="bar" icon={Upload} onClick={open} className="min-h-14 px-6 text-lg! max-md:w-full">{multiple ? "Choose files" : "Choose a file"}</Button>}
          </div>
        </div>
        {art
          ? <div aria-hidden className="flex w-[370px] flex-none justify-center [--ui-brand:var(--ui-logo)] max-lg:w-[240px] max-md:hidden">{art}</div>
          : (
            <div aria-hidden className="relative h-[260px] w-[370px] flex-none max-lg:-my-6 max-lg:-mx-8 max-lg:scale-[.82]">
              {FAN.map(({ src, className }) => (
                <Image key={src.src} src={src} alt="" unoptimized loading="eager" className={`absolute h-auto rounded-[3px] shadow-[0_8px_24px_rgb(0_0_0/0.35)] ${className}`} />
              ))}
            </div>
          )}
      </DropPanel>
    </div>
  );
}
