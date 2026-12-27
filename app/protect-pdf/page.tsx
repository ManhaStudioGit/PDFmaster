"use client";

import { Eye, EyeOff, FileText, Lock, LockOpen } from "lucide-react";
import { useId, useState } from "react";
import Button, { IconButton } from "../components/ui/Button";
import { Choices } from "../components/ui/Controls";
import Notice from "../components/ui/Notice";
import { useUsage } from "../components/UsageProvider";
import FinishedView from "../components/workspace/FinishedView";
import LimitDialog, { FreeFilesNote } from "../components/workspace/LimitDialog";
import UploadArea, { PDF_ONLY } from "../components/workspace/UploadArea";
import { ActionBar, SaveButton, Workspace } from "../components/workspace/Workspace";
import { useHandedFiles } from "../lib/handedFiles";
import { lockInZip, openZip } from "../lib/lockedZip";
import { formatSize } from "../lib/pageOrder";
import { findTool } from "../lib/tools";
import { useSavedFile } from "../lib/useSavedFile";

const TOOL = findTool("/protect-pdf");
const ZIP_ONLY = { "application/zip": [".zip"] };
const LOCK_FAILED = "The ZIP file couldn't be created. Your original is unchanged.";
const OPEN_FAILED = "That password doesn't open this file, or the ZIP is damaged.";
const NOT_A_ZIP = "Only ZIP files made with this tool can be opened here. It can't remove the password from a PDF.";

type Mode = "lock" | "open";

export default function ProtectPage() {
  const [mode, setMode] = useState<Mode>("lock");
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const saved = useSavedFile(setErrors);
  const { enforce, consume } = useUsage();
  const passwordId = useId();
  const locking = mode === "lock";

  const close = () => {
    setFile(null);
    setPassword("");
    setVisible(false);
    setErrors([]);
    saved.clear();
  };

  const open = (files: File[], rejected: File[]) => {
    close();
    if (files[0]) setFile(files[0]);
    else if (rejected.length > 0) setErrors([locking ? `${rejected[0].name} was not added because it isn't a PDF.` : NOT_A_ZIP]);
  };

  useHandedFiles((files) => {
    setMode("lock");
    open(files, []);
  });

  if (!file) {
    return (
      <Workspace tool={TOOL}>
        <UploadArea
          title={locking ? "Drop a PDF to protect" : "Drop a locked ZIP to open"}
          description={locking
            ? "Locks your PDF inside an encrypted ZIP file (AES-256). The PDF itself does not get a password."
            : "Opens a ZIP file made with this tool and gives back the PDF."}
          accept={locking ? PDF_ONLY : ZIP_ONLY} opening={null} errors={errors} onFiles={open} onCancel={close}
        >
          <div className="w-full max-w-sm">
            <Choices
              label="What to do" hideLabel columns={2} value={mode}
              options={[{ value: "lock", label: "Protect a PDF" }, { value: "open", label: "Open a locked ZIP" }]}
              onChange={(next) => { close(); setMode(next); }}
            />
          </div>
        </UploadArea>
      </Workspace>
    );
  }

  const baseName = file.name.replace(/\.(pdf|zip)$/i, "");
  if (saved.finished) {
    return (
      <Workspace tool={TOOL}>
        <FinishedView
          tool={TOOL} {...saved.finished} kind={locking ? "locked ZIP" : "PDF"} fileName={`${baseName}${locking ? ".zip" : ".pdf"}`}
          contents={locking ? "encrypted" : "unlocked"} pages={[]} backLabel="Back" onBack={saved.clear} onNewFile={close}
        >
          <p className="text-muted">
            {locking
              ? "To open it, people need the password and an unzip app that supports AES encryption. Share the password separately. The name of the PDF can still be seen in the ZIP."
              : "The password was correct. This is the PDF from the ZIP file."}
          </p>
        </FinishedView>
      </Workspace>
    );
  }

  const run = () => {
    if (!password || saved.saving || !enforce(1)) return;
    void saved.save(async () => {
      const made = locking ? await lockInZip(file, password) : await openZip(file, password);
      consume(1);
      return made;
    }, locking ? LOCK_FAILED : OPEN_FAILED);
  };

  return (
    <Workspace tool={TOOL}>
      <div inert={saved.saving} className="flex flex-1 flex-col items-center overflow-y-auto bg-canvas p-4 lg:justify-center lg:p-10">
        <form
          onSubmit={(event) => { event.preventDefault(); run(); }}
          className="flex w-full max-w-xl flex-col gap-6 rounded-2xl bg-surface p-5 shadow-card lg:p-8"
        >
          <h2 className="font-heading text-[26px] font-bold leading-tight tracking-tight">{locking ? "Choose a password" : "Type the password"}</h2>
          <div className="flex items-center gap-3 rounded-xl bg-tint px-4 py-3">
            <FileText aria-hidden className="size-6 flex-none text-brand" />
            <span className="min-w-0 flex-1 truncate font-semibold">{file.name}</span>
            <span className="text-sm text-muted">{formatSize(file.size)}</span>
          </div>
          <Notice messages={errors} />
          <div>
            <label htmlFor={passwordId} className="mb-1.5 block text-sm font-semibold">Password</label>
            <div className="flex h-12 items-center rounded-[10px] border border-control pl-3.5 pr-0.5 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-brand">
              <input
                id={passwordId} type={visible ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)}
                autoComplete={locking ? "new-password" : "off"} autoCapitalize="none" spellCheck={false}
                className="min-w-0 flex-1 bg-transparent text-base font-medium outline-none!"
              />
              <IconButton label={visible ? "Hide password" : "Show password"} icon={visible ? EyeOff : Eye} onClick={() => setVisible(!visible)} />
            </div>
            {locking && <p className="mt-2 text-sm text-muted">Write it down somewhere safe. Nobody can open the file without it, and we can&apos;t recover it.</p>}
          </div>
          <FreeFilesNote />
        </form>
      </div>
      <ActionBar name={file.name} detail={password ? "Ready" : "Type a password first"}>
        <Button kind="bar-quiet" onClick={close} disabled={saved.saving} className="min-h-[54px] lg:min-h-12">New file</Button>
        <SaveButton icon={locking ? Lock : LockOpen} saving={saved.saving} progress={null} disabled={!password} onClick={run}>
          {locking ? "Lock in a ZIP" : "Open ZIP"}
        </SaveButton>
      </ActionBar>
      <LimitDialog />
    </Workspace>
  );
}
