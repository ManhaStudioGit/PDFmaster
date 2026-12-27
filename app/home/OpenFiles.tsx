"use client";

import { FileText, Upload, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useDropzone } from "react-dropzone";
import Button, { IconButton } from "../components/ui/Button";
import Chip from "../components/ui/Chip";
import DropPanel from "../components/ui/DropPanel";
import Notice from "../components/ui/Notice";
import ToolIcon from "../components/ui/ToolIcon";
import { ALL_KINDS } from "../lib/fileKinds";
import { filesFor, handFiles } from "../lib/handedFiles";
import { count, formatSize } from "../lib/pageOrder";
import { ALL_TOOLS } from "../lib/tools";

/** Opens files first, then offers the tools that can work with them. */
export default function OpenFiles() {
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const chosenHeading = useRef<HTMLHeadingElement>(null);
  const { getRootProps, getInputProps, open, isDragActive } = useDropzone({
    accept: ALL_KINDS,
    noClick: true,
    noKeyboard: true,
    onDrop: (accepted, rejected) => {
      setErrors(rejected.map(({ file }) => `${file.name} can't be opened here. No tool works with this kind of file yet.`));
      if (accepted.length > 0) setFiles(accepted);
    },
  });

  useEffect(() => {
    if (files.length > 0) chosenHeading.current?.focus();
  }, [files]);

  const tools = ALL_TOOLS.map((tool) => ({ tool, usable: filesFor(tool, files) })).filter(({ usable }) => usable.length > 0);
  const size = formatSize(files.reduce((sum, file) => sum + file.size, 0));

  return (
    <section id="open" aria-label="Open a file" className="page-width scroll-mt-4">
      <div {...getRootProps()}>
        <input {...getInputProps({ "aria-label": "Choose files" })} />
        {errors.length > 0 && <div className="mb-3"><Notice messages={errors} onClose={() => setErrors([])} /></div>}
        {files.length === 0 ? (
          <DropPanel active={isDragActive} className="flex flex-col gap-7 px-6 py-9 md:flex-row md:items-center md:gap-8 md:px-10 md:py-12 lg:px-14">
            <div className="flex-1">
              <h2 className="font-display text-[28px] font-semibold leading-tight tracking-tight">{isDragActive ? "Let go to open" : "Drop any file here"}</h2>
              <p className="mt-2 text-[17px] text-bar-soft">You see the tools that work with it.</p>
              <ul aria-label="Kinds of files" className="mt-6 flex flex-wrap gap-2">
                {["PDF", "Pictures", "Video", "Sound", "Word", "Excel", "PowerPoint"].map((type) => <li key={type} className="flex"><Chip kind="bar">{type}</Chip></li>)}
              </ul>
            </div>
            <Button kind="bar" icon={Upload} onClick={open} className="min-h-14 px-6 text-lg">Choose a file</Button>
          </DropPanel>
        ) : (
          <div className="rounded-[20px] border border-line bg-surface p-4 shadow-float md:p-10">
            <div className="flex items-center gap-3">
              <FileText aria-hidden className="size-8 flex-none text-accent" />
              <p className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{files.length === 1 ? files[0].name : count(files.length, "file")}</span>
                <span className="block text-sm text-muted">{size}, not uploaded</span>
              </p>
              <IconButton label="Choose something else" icon={X} onClick={() => setFiles([])} />
            </div>
            <h2 ref={chosenHeading} tabIndex={-1} className="mt-8 font-display text-[28px] font-semibold leading-tight tracking-tight outline-none!">What do you want to do?</h2>
            {tools.some(({ usable }) => usable.length < files.length) && (
              <p className="mt-1 text-muted">Each tool uses only the files it can open.</p>
            )}
            <ul className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {tools.map(({ tool, usable }) => (
                <li key={tool.href}>
                  <Link
                    href={tool.href} onClick={() => handFiles(usable)}
                    className="flex h-full items-center gap-4 rounded-2xl border border-line p-4 hover:border-brand hover:bg-tint"
                  >
                    <ToolIcon icon={tool.icon} material={tool.material} size={40} />
                    <span>
                      <span className="block font-semibold leading-tight">{tool.name}</span>
                      <span className="mt-0.5 block text-sm leading-snug text-muted">{usable.length < files.length ? `Uses ${count(usable.length, "file")}` : tool.description}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
