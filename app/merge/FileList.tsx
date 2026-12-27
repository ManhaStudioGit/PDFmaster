import {
  DndContext, KeyboardSensor, MouseSensor, TouchSensor, closestCenter, useSensor, useSensors,
} from "@dnd-kit/core";
import {
  SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, Ellipsis, GripVertical, ListChecks, Trash2 } from "lucide-react";
import { useId, useState } from "react";
import { IconButton } from "../components/ui/Button";
import Dialog from "../components/ui/Dialog";
import { PagePicture } from "../components/workspace/PageFrame";
import type { PagePreview } from "../lib/pdfjs";
import FileTag from "./FileTag";

export type MergeFile = {
  id: string;
  name: string;
  /** Position in which the file was added, which gives it its letter and color. */
  number: number;
  detail: string;
  cover?: PagePreview;
};

type FileListProps = {
  files: MergeFile[];
  onMove: (id: string, overId: string) => void;
  onSelectPages: (id: string) => void;
  onRemove: (id: string) => void;
};

function FileRow({ file, onOptions }: { file: MergeFile; onOptions: () => void }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: file.id });
  return (
    <li
      ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`flex items-center gap-2 rounded-xl border bg-surface py-2 pl-0.5 pr-1 ${isDragging ? "relative z-10 border-brand shadow-float" : "border-line"}`}
    >
      <button
        ref={setActivatorNodeRef} type="button" {...attributes} {...listeners} aria-label={`Move ${file.name}`}
        className="grid h-11 w-9 flex-none cursor-grab touch-none place-items-center rounded-lg text-muted hover:bg-tint max-lg:w-11"
      >
        <GripVertical aria-hidden className="size-5" />
      </button>
      <span className="w-9 flex-none border border-line"><PagePicture preview={file.cover} /></span>
      <span className="min-w-0 flex-1 pl-1">
        <span className="block truncate font-semibold" title={file.name}>{file.name}</span>
        <span className="mt-0.5 flex items-center gap-2 text-sm text-muted"><FileTag number={file.number} />{file.detail}</span>
      </span>
      <IconButton label={`Options for ${file.name}`} icon={Ellipsis} aria-haspopup="dialog" onClick={onOptions} />
    </li>
  );
}

export default function FileList({ files, onMove, onSelectPages, onRemove }: FileListProps) {
  const contextId = useId();
  const [optionsFor, setOptionsFor] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(MouseSensor),
    useSensor(TouchSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const index = files.findIndex((file) => file.id === optionsFor);
  const file = files[index];
  const options = file ? [
    { label: "Move up", icon: ArrowUp, disabled: index === 0, run: () => onMove(file.id, files[index - 1].id) },
    { label: "Move down", icon: ArrowDown, disabled: index === files.length - 1, run: () => onMove(file.id, files[index + 1].id) },
    { label: "Select its pages", icon: ListChecks, disabled: false, run: () => onSelectPages(file.id) },
    { label: "Remove from the new file", icon: Trash2, disabled: false, run: () => onRemove(file.id) },
  ] : [];

  return (
    <>
      <DndContext
        id={contextId} sensors={sensors} collisionDetection={closestCenter}
        onDragEnd={({ active, over }) => over && onMove(`${active.id}`, `${over.id}`)}
      >
        <SortableContext items={files} strategy={verticalListSortingStrategy}>
          <ol aria-label="Files, in order" className="flex flex-col gap-2.5">
            {files.map((item) => <FileRow key={item.id} file={item} onOptions={() => setOptionsFor(item.id)} />)}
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
                <Icon aria-hidden className="size-5 text-brand" />{label}
              </button>
            </li>
          ))}
        </ul>
      </Dialog>
    </>
  );
}
