import { useDropzone, type Accept } from "react-dropzone";
import { FolderOpen, HardDrive, LoaderCircle, Upload } from "lucide-react";
import Button from "../ui/Button";
import Notice from "../ui/Notice";

type UploadAreaProps = {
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
  /** Shown above the sheet. */
  children?: React.ReactNode;
};

export const PDF_ONLY = { "application/pdf": [".pdf"] };

/** The first screen of a tool: a sheet with a turned corner to drop files on. */
export default function UploadArea(props: UploadAreaProps) {
  const { title, description, multiple = false, accept = PDF_ONLY, opening, errors, onFiles, onCancel, children } = props;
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

  return (
    <div {...getRootProps()} className="flex flex-1 flex-col items-center justify-center gap-5 overflow-y-auto p-4 lg:p-10">
      <input {...getInputProps({ multiple, "aria-label": title })} />
      {children}
      <div className="w-full max-w-3xl">
        <Notice messages={errors} />
      </div>
      <div className="relative w-full max-w-3xl drop-shadow-xl">
        <div className={`rounded-2xl p-3 [clip-path:polygon(0_0,calc(100%-56px)_0,100%_56px,100%_100%,0_100%)] ${isDragActive ? "bg-tint" : "bg-surface"}`}>
          <div className={`flex min-h-[22rem] flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brand px-5 py-12 text-center [clip-path:polygon(0_0,calc(100%-58px)_0,100%_58px,100%_100%,0_100%)] ${isDragActive ? "border-solid" : ""}`}>
            <span className="mb-4 grid size-20 place-items-center rounded-[20px] bg-brand text-on-brand">
              {opening ? <LoaderCircle aria-hidden className="size-9 animate-spin" /> : <Upload aria-hidden className="size-9" />}
            </span>
            {opening ? (
              <div role="status">
                <h2 className="font-heading text-3xl font-bold tracking-tight">Opening your file</h2>
                <p className="mt-2 break-all text-[17px] text-muted">{opening}</p>
              </div>
            ) : (
              <>
                <h2 className="font-heading text-3xl font-bold tracking-tight lg:text-[34px]">{isDragActive ? "Let go to open" : title}</h2>
                <p className="max-w-md text-balance text-[17px] text-muted">{description}</p>
              </>
            )}
            <div className="mt-5">
              {opening
                ? <Button onClick={onCancel}>Cancel</Button>
                : <Button kind="primary" icon={FolderOpen} onClick={open} className="min-h-14 px-7 text-[17px]">{multiple ? "Choose files" : "Choose a file"}</Button>}
            </div>
          </div>
        </div>
        <svg aria-hidden="true" viewBox="0 0 56 56" className="absolute right-0 top-0 size-14">
          <path d="M0 0V56H56Z" fill="var(--ui-mark)" />
        </svg>
      </div>
      <p className="flex items-center gap-2 text-sm font-medium text-muted">
        <HardDrive aria-hidden className="size-[17px]" />
        Your files stay on this device. They are not uploaded.
      </p>
    </div>
  );
}
