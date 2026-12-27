import { SignInButton, SignUpButton } from "@clerk/nextjs";
import { useUsage } from "../UsageProvider";
import Button from "../ui/Button";
import Dialog from "../ui/Dialog";

export function FreeFilesNote() {
  const { remaining, limit } = useUsage();
  return <p className="text-sm text-muted">Saving uses one of your free files. You have {remaining} of {limit} left.</p>;
}

/** Shown when the free files are used up. */
export default function LimitDialog() {
  const { gateOpen, closeGate, used, limit, isSignedIn } = useUsage();
  return (
    <Dialog title="Free limit reached" shape="sheet" open={gateOpen} onClose={closeGate}>
      {isSignedIn
        ? <p>You&apos;ve processed {used} of {limit} files. Contact us for a higher plan.</p>
        : (
          <>
            <p>You&apos;ve used all {limit} free files. Create a free account to get 25 more. Your work stays open here.</p>
            {/* Clerk opens its own window, which can't show above an open dialog. */}
            <div className="mt-5 flex flex-wrap gap-2.5" onClickCapture={closeGate}>
              <SignUpButton mode="modal"><Button kind="primary">Create free account</Button></SignUpButton>
              <SignInButton mode="modal"><Button>I already have an account</Button></SignInButton>
            </div>
          </>
        )}
    </Dialog>
  );
}
