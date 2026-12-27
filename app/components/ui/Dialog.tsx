import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { IconButton } from "./Button";

type DialogProps = {
  title: string;
  open: boolean;
  onClose: () => void;
  /** "sheet" sits at the bottom on small screens. "full" fills the window and its content goes to the edges. */
  shape?: "center" | "sheet" | "full";
  children: React.ReactNode;
};

const SHAPES = {
  center: "m-auto max-h-[85dvh] max-w-3xl rounded-[20px] max-sm:max-w-[calc(100%-1.5rem)]",
  sheet: "mx-auto mb-0 mt-auto max-h-[85dvh] max-w-2xl rounded-t-[20px] md:mb-auto md:rounded-b-[20px]",
  full: "m-auto h-[calc(100dvh-1.5rem)] max-h-none max-w-[min(72rem,calc(100%-1.5rem))] rounded-[20px]",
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
      className={`w-full overflow-hidden bg-surface p-0 text-ink shadow-float ${SHAPES[shape]}`}
    >
      {open && (
        <div className={`flex flex-col ${shape === "full" ? "h-full" : "max-h-[85dvh]"}`}>
          <div className="flex items-center justify-between gap-4 py-3 pl-5 pr-3">
            <h2 className="truncate font-heading text-xl font-bold tracking-tight">{title}</h2>
            <IconButton label="Close" icon={X} onClick={onClose} />
          </div>
          {shape === "full" ? children : <div className="overflow-y-auto px-5 pb-6">{children}</div>}
        </div>
      )}
    </dialog>
  );
}
