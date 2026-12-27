import { SignInButton, SignUpButton } from "@clerk/nextjs";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { AUTH_LIMIT, useUsage } from "../UsageProvider";
import Button, { buttonClass } from "../ui/Button";
import Dialog from "../ui/Dialog";

export function FreeFilesNote() {
  const { remaining, limit } = useUsage();
  return <p className="text-sm text-muted">Saving uses one of your free files. You have {remaining} of {limit} left.</p>;
}

/** Shown when the free files are used up. */
export default function LimitDialog() {
  const { gateOpen, closeGate, limit, isSignedIn } = useUsage();
  return (
    <Dialog title={`You have used your ${limit} free files`} shape="sheet" open={gateOpen} onClose={closeGate}>
      <p className="text-muted">Your pages stay open and nothing is lost.</p>
      <div className="mt-5 flex flex-col gap-1 rounded-[14px] border-2 border-brand p-[18px]">
        {isSignedIn ? (
          <>
            <h3 className="text-lg font-bold">Need more files?</h3>
            <p className="mb-3.5 text-muted">Write to us and tell us what you use the tools for.</p>
            <Link href="/contact" className={buttonClass("primary", "min-h-12")}>Contact us</Link>
          </>
        ) : (
          <>
            <h3 className="text-lg font-bold">Free account</h3>
            <p className="font-display text-[28px] font-semibold leading-tight tracking-tight">{AUTH_LIMIT} files</p>
            <p className="mb-3.5 text-muted">No card needed.</p>
            {/* Clerk opens its own window, which can't show above an open dialog. */}
            <div className="flex flex-wrap gap-2.5 *:flex-1" onClickCapture={closeGate}>
              <SignUpButton mode="modal"><Button kind="primary" className="min-h-12">Create free account</Button></SignUpButton>
              <SignInButton mode="modal"><Button className="min-h-12">I already have an account</Button></SignInButton>
            </div>
          </>
        )}
      </div>
      <div className="-mx-3 mt-3.5 flex flex-wrap justify-between gap-x-2">
        <Button kind="quiet" icon={ArrowLeft} onClick={closeGate} className="px-3">Back to my pages</Button>
        <Link href="/pricing" onClick={closeGate} className={buttonClass("quiet", "px-3")}>Compare plans</Link>
      </div>
    </Dialog>
  );
}
