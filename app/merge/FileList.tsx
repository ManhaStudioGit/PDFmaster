import { DndContext, MouseSensor, TouchSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, GripVertical, ListChecks, Trash2, X } from "lucide-react";
import { useId, useState } from "react";
import Button, { IconButton } from "../components/ui/Button";
import Dialog from "../components/ui/Dialog";
import { PagePicture } from "../components/workspace/PageFrame";
import type { PagePreview } from "../lib/pdfjs";

export type MergeFile = {
  id: string;
  name: string;
  detail: string;
  /** The pages that go in the new PDF, in order. */
  pages: { id: string; preview?: PagePreview }[];
};

type FileListProps = {
  files: MergeFile[];
  onMove: (id: string, overId: string) => void;
  onChoosePages: (id: string) => void;
  onRemove: (id: string) => void;
};

type FileCardProps = {
  file: MergeFile;
  number: number;
  onStep: (step: -1 | 1) => void;
  onOptions: () => void;
  onChoosePages: () => void;
  onRemove: () => void;
};

// Phones and tablets have room for fewer pages.
const FEW = 4;
const MANY = 6;

function FileCard({ file, number, onStep, onOptions, onChoosePages, onRemove }: FileCardProps) {
  const { listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: file.id });
  const total = file.pages.length;

  return (
    <li
      ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`rounded-[14px] bg-surface p-3 md:px-4 ${isDragging ? "relative z-10 shadow-float outline-2 outline-brand" : "shadow-card"}`}
    >
      <div className="flex items-center gap-1 md:gap-2">
        <button
          ref={setActivatorNodeRef} type="button" {...listeners} onClick={onOptions}
          onKeyDown={(event) => {
            const step = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
            if (!step) return;
            event.preventDefault();
            onStep(step);
          }}
          aria-label={`Move ${file.name}`} aria-haspopup="dialog" title="Drag to move, or press for more"
          className="-ml-2 grid size-11 flex-none cursor-grab touch-none place-items-center rounded-lg text-muted hover:bg-tint md:-ml-1"
        >
          <GripVertical aria-hidden className="size-5" />
        </button>
        <span aria-hidden className="min-w-6 flex-none text-center font-display text-2xl font-semibold text-accent">{number}</span>
        <span className="min-w-0 flex-1 pl-2">
          <span className="block truncate font-semibold leading-snug" title={file.name}>{file.name}</span>
          <span className="block truncate text-sm text-muted">{file.detail}</span>
        </span>
        <Button kind="quiet" icon={ListChecks} onClick={onChoosePages} aria-label={`Choose pages of ${file.name}`} className="max-md:hidden">Choose pages</Button>
        <IconButton label={`Remove ${file.name}`} icon={X} onClick={onRemove} />
      </div>
      <button
        type="button" onClick={onChoosePages}
        className="mt-2 flex max-w-full items-center gap-2 rounded-lg text-left md:ml-11 md:gap-3"
      >
        <span className="sr-only">Pages of {file.name}, choose</span>
        {file.pages.slice(0, MANY).map((page, index) => (
          <span key={page.id} className={`w-[46px] flex-none shadow-card md:w-[84px] ${index >= FEW ? "max-xl:hidden" : ""}`}>
            <PagePicture preview={page.preview} />
          </span>
        ))}
        {total > FEW && <span className="text-muted xl:hidden">and {total - FEW} more</span>}
        {total > MANY && <span className="text-muted max-xl:hidden">and {total - MANY} more</span>}
      </button>
    </li>
  );
}

/** The files as cards, in the order they go into the new PDF. */
export default function FileList({ files, onMove, onChoosePages, onRemove }: FileListProps) {
  const contextId = useId();
  const [optionsFor, setOptionsFor] = useState<string | null>(null);
  const [moved, setMoved] = useState("");
  // A short press opens the options, so moving starts after a few pixels.
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { distance: 5 } }),
  );
  const index = files.findIndex((file) => file.id === optionsFor);
  const file = files[index];

  const move = (from: number, step: -1 | 1) => {
    const target = files[from + step];
    if (!target) return;
    onMove(files[from].id, target.id);
    setMoved(`${files[from].name} is now file ${from + step + 1} of ${files.length}`);
  };
  const options = file ? [
    { label: "Move up", icon: ArrowUp, disabled: index === 0, run: () => move(index, -1) },
    { label: "Move down", icon: ArrowDown, disabled: index === files.length - 1, run: () => move(index, 1) },
    { label: "Choose pages", icon: ListChecks, disabled: false, run: () => onChoosePages(file.id) },
    { label: "Remove from the new PDF", icon: Trash2, disabled: false, run: () => onRemove(file.id) },
  ] : [];

  return (
    <>
      <p role="status" className="sr-only">{moved}</p>
      <DndContext
        id={contextId} sensors={sensors} collisionDetection={closestCenter}
        onDragEnd={({ active, over }) => over && onMove(`${active.id}`, `${over.id}`)}
      >
        <SortableContext items={files} strategy={verticalListSortingStrategy}>
          <ol aria-label="Files, in order" className="flex flex-col gap-3.5">
            {files.map((item, position) => (
              <FileCard
                key={item.id} file={item} number={position + 1}
                onStep={(step) => move(position, step)} onOptions={() => setOptionsFor(item.id)}
                onChoosePages={() => onChoosePages(item.id)} onRemove={() => onRemove(item.id)}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
      <Dialog title={file?.name ?? "File"} shape="sheet" open={Boolean(file)} onClose={() => setOptionsFor(null)}>
        <ul className="-mx-2">
          {options.map(({ label, icon: Icon, disabled, run }) => (
            <li key={label}>
              <button
                type="button" disabled={disabled} onClick={() => { setOptionsFor(null); run(); }}
                className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left font-semibold hover:bg-tint disabled:opacity-50"
              >
                <Icon aria-hidden className="size-5 text-accent" />{label}
              </button>
            </li>
          ))}
        </ul>
      </Dialog>
    </>
  );
}
