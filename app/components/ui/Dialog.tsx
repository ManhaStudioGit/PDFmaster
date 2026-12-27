import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { IconButton } from "./Button";

type DialogProps = {
  title: string;
  open: boolean;
  onClose: () => void;
  /** "sheet" slides up from the bottom on small screens. */
  shape?: "center" | "sheet";
  children: React.ReactNode;
};

/** The browser's own dialog keeps focus inside, closes on Escape and gives focus back. */
export default function Dialog({ title, open, onClose, shape = "center", children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (open && dialog && !dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLElement>("input[type=search]")?.focus();
    }
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref} aria-label={title} onClose={onClose}
      onClick={(event) => event.target === ref.current && onClose()}
      className={`max-h-[85dvh] w-full overflow-hidden bg-surface p-0 text-ink shadow-float ${
        shape === "sheet" ? "mx-auto mb-0 mt-auto max-w-2xl rounded-t-2xl" : "m-auto max-w-3xl rounded-2xl max-sm:max-w-[calc(100%-1.5rem)]"
      }`}
    >
      {open && (
        <div className="flex max-h-[85dvh] flex-col">
          <div className="flex items-center justify-between gap-4 py-3 pl-5 pr-3">
            <h2 className="font-heading text-xl font-bold tracking-tight">{title}</h2>
            <IconButton label="Close" icon={X} onClick={onClose} />
          </div>
          <div className="overflow-y-auto px-5 pb-6">{children}</div>
        </div>
      )}
    </dialog>
  );
}
