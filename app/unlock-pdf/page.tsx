"use client";

import { ArrowDown, FileLock, FileText, Info, LockOpen } from "lucide-react";
import { useState } from "react";
import Button from "../components/ui/Button";
import Notice from "../components/ui/Notice";
import PasswordField from "../components/ui/PasswordField";
import FileCard from "../components/workspace/FileCard";
import FinishedView from "../components/workspace/FinishedView";
import ToolStart from "../components/workspace/ToolStart";
import { ActionBar, Fact, PanelTitle, SaveButton, Tip, WorkArea, secondAction } from "../components/workspace/Workspace";
import { useHandedFiles } from "../lib/handedFiles";
import { formatSize, withoutExtension } from "../lib/pageOrder";
import { NotLockedError, WrongPasswordError, unlockPdf } from "../lib/pdfPassword";
import { findTool } from "../lib/tools";
import { useSavedFile } from "../lib/useSavedFile";

const TOOL = findTool("/unlock-pdf");
const STEPS = [
  { title: "Choose the locked PDF", text: "Pick it, or drop it on the page." },
  { title: "Type its password", text: "You need to know it. The tool does not guess passwords." },
  { title: "Save", text: "You get a copy that opens without a password." },
];
const QUESTIONS = [
  { title: "Are my file and password uploaded?", text: "No. The tool runs in your browser, so both stay on your device." },
  { title: "I forgot the password. What now?", text: "We can't help with that. Ask the person who sent the file for the password or an open copy." },
  { title: "What about limits on printing or copying?", text: "They go away too, if you know the password that sets them." },
];
const FAILED = "This PDF couldn't be unlocked. It may be damaged, or use a kind of protection this tool can't open.";

export default function UnlockPage() {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const saved = useSavedFile(setErrors);

  const close = () => {
    setFile(null);
    setPassword("");
    setErrors([]);
    saved.clear();
  };
  const open = (files: File[], rejected: File[] = []) => {
    close();
    if (files[0]) setFile(files[0]);
    else if (rejected[0]) setErrors([`${rejected[0].name} was not added because it isn't a PDF.`]);
  };
  useHandedFiles(open);

  if (!file) {
    return (
      <ToolStart
        tool={TOOL} intro="Remove a password you know, so the file opens freely." steps={STEPS} questions={QUESTIONS}
        next={["/protect-pdf", "/merge", "/edit-pdf", "/compress"]}
        upload={{ title: "Drop your locked PDF here", description: "Choose one file. You type its password next.", opening: null, errors, onFiles: open, onCancel: close }}
      />
    );
  }

  const name = withoutExtension(file.name);
  if (saved.finished) {
    return (
      <FinishedView tool={TOOL} {...saved.finished} fileName={`${name}-unlocked.pdf`} contents="no password" pages={[]} backLabel="Back" onBack={saved.clear} onNewFile={close}>
        <p className="text-muted">Anyone who has this copy can open it. The locked original has not changed.</p>
      </FinishedView>
    );
  }

  const run = () => {
    if (!password || saved.saving) return;
    void saved.save(async () => {
      try {
        return await unlockPdf(file, password);
      } catch (error) {
        if (error instanceof WrongPasswordError) setErrors(["That password doesn't open this file. Check capital letters and spaces, then try again."]);
        else if (error instanceof NotLockedError) setErrors(["This PDF has no password. You can use it in every tool as it is."]);
        else throw error;
        return null;
      }
    }, FAILED);
  };

  return (
    <WorkArea
      tool={TOOL} settingsBelow saving={saved.saving}
      settings={(
        <>
          <form onSubmit={(event) => { event.preventDefault(); run(); }} className="flex flex-col gap-4">
            <PanelTitle>Type the password</PanelTitle>
            <PasswordField value={password} onChange={setPassword} />
          </form>
          <div>
            <PanelTitle>Your file</PanelTitle>
            <dl className="mt-1.5"><Fact label="Size">{formatSize(file.size)}</Fact></dl>
          </div>
          <Tip icon={Info}>Only unlock files you are allowed to use without a password.</Tip>
          <Button onClick={close} className="self-start md:hidden">Use another file</Button>
        </>
      )}
      actions={(
        <ActionBar name={password ? "Ready to unlock" : "Type the password first"} detail={<span className="max-md:hidden">The password stays on your device</span>}>
          <Button kind="bar-quiet" onClick={close} disabled={saved.saving} className={secondAction}>Use another file</Button>
          <SaveButton icon={LockOpen} saving={saved.saving} progress={null} disabled={!password} onClick={run}>Unlock and save</SaveButton>
        </ActionBar>
      )}
    >
      <section aria-label="File" className="flex min-w-0 flex-1 flex-col items-center gap-6 overflow-y-auto bg-canvas p-4 max-md:flex-none max-md:overflow-visible md:p-8">
        {errors.length > 0 && <div className="w-full max-w-lg"><Notice messages={errors} /></div>}
        <div className="flex w-full max-w-lg flex-col items-center gap-3 md:my-auto">
          <FileCard icon={FileLock} name={file.name} detail="Your file now" />
          <ArrowDown aria-hidden className="size-7 flex-none text-accent" />
          <FileCard icon={FileText} name={`${name}-unlocked.pdf`} detail="Opens without a password" strong />
        </div>
      </section>
    </WorkArea>
  );
}
