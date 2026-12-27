"use client";

import { ArrowDown, Eye, EyeOff, FileLock, FileText, Info, Lock, LockOpen } from "lucide-react";
import { useId, useState } from "react";
import Button, { IconButton } from "../components/ui/Button";
import { Choices } from "../components/ui/Controls";
import Notice from "../components/ui/Notice";
import { useUsage } from "../components/UsageProvider";
import FinishedView from "../components/workspace/FinishedView";
import LimitDialog, { FreeFilesNote } from "../components/workspace/LimitDialog";
import ToolStart from "../components/workspace/ToolStart";
import { PDF_ONLY } from "../components/workspace/UploadArea";
import { ActionBar, Fact, PanelTitle, SaveButton, Tip, Warning, WorkArea, secondAction } from "../components/workspace/Workspace";
import { useHandedFiles } from "../lib/handedFiles";
import { lockInZip, openZip } from "../lib/lockedZip";
import { formatSize } from "../lib/pageOrder";
import { findTool } from "../lib/tools";
import { useSavedFile } from "../lib/useSavedFile";

const TOOL = findTool("/protect-pdf");
const ZIP_ONLY = { "application/zip": [".zip"] };
const LOCK_STEPS = [
  { title: "Choose a file", text: "Pick it, or drop it on the page." },
  { title: "Choose a password", text: "Keep it somewhere safe. Nobody can recover it for you." },
  { title: "Save", text: "You get an encrypted ZIP file with your PDF inside." },
];
const OPEN_STEPS = [
  { title: "Choose the ZIP", text: "Pick a file that was locked with this tool." },
  { title: "Type the password", text: "It is the one that was chosen when the file was locked." },
  { title: "Save", text: "You get the PDF back, as it was before." },
];
const QUESTIONS = [
  { title: "How is it locked?", text: "Your PDF goes into a ZIP file with AES-256 encryption. The PDF itself does not get a password." },
  { title: "Are my file and password uploaded?", text: "No. The tool runs in your browser, so both stay on your device." },
  { title: "How do people open it?", text: "With the password and an unzip app that supports AES encryption, or on this page." },
];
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
      <ToolStart
        tool={TOOL} intro="Lock a PDF so only people with the password can open it." steps={locking ? LOCK_STEPS : OPEN_STEPS} questions={QUESTIONS}
        next={["/sign-pdf", "/redact-pdf", "/watermark", "/compress"]}
        upload={{
          title: locking ? "Drop your PDF here" : "Drop your locked ZIP here",
          description: locking ? "Choose one file. You pick a password next." : "Choose a ZIP file that was made with this tool.",
          accept: locking ? PDF_ONLY : ZIP_ONLY, opening: null, errors, onFiles: open, onCancel: close,
        }}
      >
        <div className="max-w-sm">
          <Choices
            label="What to do" hideLabel columns={2} value={mode}
            options={[{ value: "lock", label: "Lock a PDF" }, { value: "open", label: "Open a locked ZIP" }]}
            onChange={(next) => { close(); setMode(next); }}
          />
        </div>
      </ToolStart>
    );
  }

  const baseName = file.name.replace(/\.(pdf|zip)$/i, "");
  if (saved.finished) {
    return (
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

  const settings = (
    <>
      <form onSubmit={(event) => { event.preventDefault(); run(); }} className="flex flex-col gap-4">
        <PanelTitle>{locking ? "Choose a password" : "Type the password"}</PanelTitle>
        <div>
          <label htmlFor={passwordId} className="mb-1.5 block font-semibold">Password</label>
          <div className="flex h-12 items-center rounded-[10px] border border-control pl-3.5 pr-0.5 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ink">
            <input
              id={passwordId} type={visible ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)}
              autoComplete={locking ? "new-password" : "off"} autoCapitalize="none" spellCheck={false}
              className="min-w-0 flex-1 bg-transparent text-base font-medium outline-none!"
            />
            <IconButton label={visible ? "Hide password" : "Show password"} icon={visible ? EyeOff : Eye} onClick={() => setVisible(!visible)} />
          </div>
        </div>
      </form>
      {locking && (
        <Warning>
          <strong className="font-semibold">Write it down somewhere safe.</strong> Nobody can open the file without it, and we can&apos;t recover it.
        </Warning>
      )}
      <div>
        <PanelTitle>{locking ? "Your locked file" : "Your PDF"}</PanelTitle>
        <dl className="mt-1.5">
          <Fact label="Saved as">{locking ? "ZIP file" : "PDF"}</Fact>
          {locking && <Fact label="Encryption">AES-256</Fact>}
          <Fact label="Size now">{formatSize(file.size)}</Fact>
        </dl>
      </div>
      <FreeFilesNote />
      <Button onClick={close} className="self-start md:hidden">Use another file</Button>
    </>
  );
  const fileCard = (Icon: typeof Lock, name: string, detail: string, strong = false) => (
    <div className={`flex w-full min-w-0 items-center gap-4 rounded-2xl border-2 bg-surface p-5 shadow-card ${strong ? "border-brand" : "border-transparent"}`}>
      <span className={`grid size-14 flex-none place-items-center rounded-xl ${strong ? "bg-brand text-on-brand" : "bg-tint text-accent"}`}><Icon aria-hidden className="size-7" /></span>
      <span className="min-w-0">
        <span className="block break-words text-lg font-semibold leading-tight">{name}</span>
        <span className="mt-0.5 block text-muted">{detail}</span>
      </span>
    </div>
  );

  return (
    <WorkArea
      tool={TOOL} settings={settings} settingsBelow saving={saved.saving}
      actions={(
        <>
          <ActionBar
            name={password ? (locking ? "Ready to lock" : "Ready to open") : "Type a password first"}
            detail={<span className="max-md:hidden">{locking ? "Your original file does not change" : "The password stays on your device"}</span>}
          >
            <Button kind="bar-quiet" onClick={close} disabled={saved.saving} className={secondAction}>Use another file</Button>
            <SaveButton icon={locking ? Lock : LockOpen} saving={saved.saving} progress={null} disabled={!password} onClick={run}>
              {locking ? "Save locked ZIP" : "Open and save PDF"}
            </SaveButton>
          </ActionBar>
          <LimitDialog />
        </>
      )}
    >
      <section aria-label="File" className="flex min-w-0 flex-1 flex-col items-center gap-6 overflow-y-auto bg-canvas p-4 max-md:flex-none max-md:overflow-visible md:p-8">
        {errors.length > 0 && <div className="w-full max-w-lg"><Notice messages={errors} /></div>}
        <div className="flex w-full max-w-lg flex-col items-center gap-3 md:my-auto">
          {fileCard(locking ? FileText : FileLock, file.name, locking ? "Anyone can open it now" : "Locked with a password")}
          <ArrowDown aria-hidden className="size-7 flex-none text-accent" />
          {locking
            ? fileCard(FileLock, `${baseName}.zip`, "Opens only with your password", true)
            : fileCard(FileText, `${baseName}.pdf`, "Your PDF, as it was before", true)}
          {locking && (
            <div className="mt-4 flex flex-col gap-2.5 max-md:hidden">
              <Tip icon={Info}>People need the password and an unzip app that supports AES encryption.</Tip>
              <Tip icon={Info}>The PDF inside does not get a password itself. Its name can still be seen in the ZIP.</Tip>
            </div>
          )}
        </div>
      </section>
    </WorkArea>
  );
}
