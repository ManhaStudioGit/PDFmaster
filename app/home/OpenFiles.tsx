"use client";

import { FileText, FolderOpen, HardDrive, Upload, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useDropzone } from "react-dropzone";
import Button, { IconButton } from "../components/ui/Button";
import Notice from "../components/ui/Notice";
import ToolIcon from "../components/ui/ToolIcon";
import { filesFor, handFiles } from "../lib/handedFiles";
import { count, formatSize } from "../lib/pageOrder";
import { ALL_TOOLS, findTool } from "../lib/tools";

const SHOWN_FIRST = ["/merge", "/split", "/rotate", "/edit-pdf", "/sign-pdf"].map(findTool);

/** Opens files first, then offers the tools that can work with them. */
export default function OpenFiles() {
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const chosenHeading = useRef<HTMLHeadingElement>(null);
  const { getRootProps, getInputProps, open, isDragActive } = useDropzone({
    accept: { "application/pdf": [".pdf"], "image/png": [".png"], "image/jpeg": [".jpg", ".jpeg"] },
    noClick: true,
    noKeyboard: true,
    onDrop: (accepted, rejected) => {
      setErrors(rejected.map(({ file }) => `${file.name} can't be opened here. Choose a PDF, PNG or JPG file.`));
      if (accepted.length > 0) setFiles(accepted);
    },
  });

  useEffect(() => {
    if (files.length > 0) chosenHeading.current?.focus();
  }, [files]);

  const tools = ALL_TOOLS.map((tool) => ({ tool, usable: filesFor(tool, files) })).filter(({ usable }) => usable.length > 0);
  const size = formatSize(files.reduce((sum, file) => sum + file.size, 0));

  return (
    <section aria-label="Open a file">
      <div {...getRootProps()}>
        <input {...getInputProps({ "aria-label": "Choose PDFs or images" })} />
        {errors.length > 0 && <div className="mb-3"><Notice messages={errors} onClose={() => setErrors([])} /></div>}
        <div className="relative drop-shadow-xl">
          <div className={`rounded-2xl p-1.5 [clip-path:polygon(0_0,calc(100%-40px)_0,100%_40px,100%_100%,0_100%)] lg:p-3.5 lg:[clip-path:polygon(0_0,calc(100%-72px)_0,100%_72px,100%_100%,0_100%)] ${isDragActive ? "bg-tint" : "bg-surface"}`}>
            {files.length === 0 ? (
              <div className={`flex flex-col gap-4 rounded-[10px] border-brand p-5 lg:flex-row lg:items-center lg:gap-9 lg:border-2 lg:px-11 lg:py-10 lg:[clip-path:polygon(0_0,calc(100%-74px)_0,100%_74px,100%_100%,0_100%)] ${isDragActive ? "border-solid" : "border-dashed"}`}>
                <span className="hidden size-[92px] flex-none place-items-center rounded-[22px] bg-brand text-on-brand lg:grid">
                  <Upload aria-hidden className="size-10" />
                </span>
                <div className="flex-1">
                  <h2 className="pr-8 font-heading text-2xl font-bold leading-tight tracking-tight lg:text-[34px]">
                    {isDragActive ? "Let go to open" : <><span className="lg:hidden">Open a PDF or images</span><span className="max-lg:hidden">Drop PDFs or images here</span></>}
                  </h2>
                  <p className="mt-2 text-muted lg:text-[17px]">Your file opens on this device, then you choose a tool.</p>
                  <ul aria-label="Some of the tools" className="mt-4 hidden flex-wrap items-center gap-2 lg:flex">
                    {SHOWN_FIRST.map((tool) => (
                      <li key={tool.href} className="flex items-center gap-2 rounded-[10px] border border-line bg-page py-1.5 pl-2 pr-3.5 font-medium">
                        <ToolIcon name={tool.icon} size={30} />{tool.name.replace(" PDF", "")}
                      </li>
                    ))}
                    <li className="pl-1 text-muted">and {ALL_TOOLS.length - SHOWN_FIRST.length} more</li>
                  </ul>
                </div>
                <Button kind="primary" icon={FolderOpen} onClick={open} className="min-h-[52px] rounded-xl text-[17px] lg:mr-10 lg:min-h-[60px] lg:px-8 lg:text-lg">Choose files</Button>
                <p className="flex items-center gap-2 text-sm font-medium text-muted lg:hidden"><HardDrive aria-hidden className="size-[17px]" />Files stay on this device</p>
              </div>
            ) : (
              <div className="p-5 lg:px-9 lg:py-7">
                <div className="flex items-center gap-3 pr-8 lg:pr-14">
                  <FileText aria-hidden className="size-8 flex-none text-brand" />
                  <p className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{files.length === 1 ? files[0].name : count(files.length, "file")}</span>
                    <span className="block text-sm text-muted">{size}, not uploaded</span>
                  </p>
                  <IconButton label="Choose something else" icon={X} onClick={() => setFiles([])} />
                </div>
                <h2 ref={chosenHeading} tabIndex={-1} className="mt-5 font-heading text-2xl font-bold tracking-tight outline-none! lg:text-[28px]">What do you want to do?</h2>
                {tools.some(({ usable }) => usable.length < files.length) && (
                  <p className="mt-1 text-muted">Each tool uses only the files it can open.</p>
                )}
                <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {tools.map(({ tool, usable }) => (
                    <li key={tool.href}>
                      <Link
                        href={tool.href} onClick={() => handFiles(usable)}
                        className="flex h-full items-center gap-3 rounded-xl border border-line px-3 py-2 hover:border-brand hover:bg-tint"
                      >
                        <ToolIcon name={tool.icon} size={34} />
                        <span>
                          <span className="block font-semibold">{tool.name}</span>
                          <span className="block text-sm text-muted">{usable.length < files.length ? `Uses ${count(usable.length, "file")}` : tool.description}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <svg aria-hidden="true" viewBox="0 0 56 56" className="absolute right-0 top-0 size-10 lg:size-[72px]">
            <path d="M0 0V56H56Z" fill="var(--ui-mark)" />
          </svg>
        </div>
      </div>
    </section>
  );
}
