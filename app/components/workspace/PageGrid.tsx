import {
  DndContext, DragOverlay, MouseSensor, TouchSensor, closestCenter, pointerWithin,
  useDraggable, useDroppable, useSensor, useSensors, type CollisionDetection,
} from "@dnd-kit/core";
import { Maximize2 } from "lucide-react";
import { useId, useRef, useState } from "react";
import { PagePicture, PageSlot, SelectedCorner } from "./PageFrame";
import { count, landsAfter, type Step } from "../../lib/pageOrder";
import type { PagePreview } from "../../lib/pdfjs";

export type GridPage = {
  id: string;
  preview?: PagePreview;
  rotation?: number;
  /** Read aloud before the status. It has the words of the caption in it. */
  label: string;
  caption: React.ReactNode;
  /** At the end of the caption, such as "Turned". */
  status?: string;
  /** Leave out when the grid shows pages instead of choosing them. Pages to choose sit on cards. */
  selected?: boolean;
  /** Drawn on top of the page. */
  overlay?: React.ReactNode;
  /** Shown faintly, because the page won't be in the new file. */
  faint?: boolean;
  /** The page shown in the middle of the window. */
  current?: boolean;
};

type PageGridProps = {
  label: string;
  pages: GridPage[];
  className: string;
  onToggle: (id: string, range: boolean) => void;
  /** Adds a button to each page that shows it large. */
  onLook?: (id: string) => void;
  move?: {
    /** The pages that travel along when this one is dragged. */
    group: (id: string) => string[];
    onDrop: (activeId: string, overId: string) => void;
    onStep: (id: string, step: Step) => void;
  };
};

type Line = "before" | "after" | null;

function Tile({ page, movable, line, moving, onLook, ...button }: {
  page: GridPage;
  onLook?: () => void;
  movable: boolean;
  line: Line;
  moving: boolean;
} & React.ComponentProps<"button">) {
  const draggable = useDraggable({ id: page.id, disabled: !movable });
  const droppable = useDroppable({ id: page.id, disabled: !movable });
  const { onMouseDown, onTouchStart } = draggable.listeners ?? {};
  const card = page.selected !== undefined;
  const look = card
    ? `gap-0 rounded-xl p-2 pb-0 shadow-card lg:p-2.5 lg:pb-0 ${page.selected ? "border-brand bg-tint" : "border-transparent bg-surface hover:border-line"}`
    : `gap-1.5 rounded-lg p-1 ${page.current ? "border-brand ring-1 ring-brand" : "border-transparent"}`;

  return (
    <div className="group relative min-w-0">
      <button
        {...button}
        ref={(element) => { draggable.setNodeRef(element); droppable.setNodeRef(element); }}
        type="button" data-page-id={page.id} aria-label={page.status ? `${page.label}, ${page.status}` : page.label} aria-pressed={page.selected} aria-current={!card && page.current ? "page" : undefined}
        onMouseDown={onMouseDown as React.MouseEventHandler} onTouchStart={onTouchStart as React.TouchEventHandler}
        className={`relative flex w-full touch-manipulation select-none flex-col items-center border-2 [-webkit-touch-callout:none] ${look}`}
      >
        {moving
          ? <span className="block aspect-[1/1.414] w-full rounded border-2 border-dashed border-control" />
          : (
            <PageSlot preview={page.preview} rotation={page.rotation} className={`${card ? "outline-1 -outline-offset-1 outline-line" : "shadow-card"} ${page.faint ? "opacity-40" : ""}`}>
              {page.overlay}
            </PageSlot>
          )}
        {page.selected && !moving && <SelectedCorner />}
        <span className={`flex max-w-full items-center gap-x-1.5 text-sm font-semibold ${card ? "min-h-9 w-full justify-between lg:min-h-[38px]" : "min-h-6 flex-wrap justify-center"}`}>
          {moving ? <span className="font-normal text-muted">Moving</span> : page.caption}{" "}
          {!moving && page.status && <span className="truncate font-normal text-muted">{page.status}</span>}
        </span>
      </button>
      {line && (
        <span aria-hidden className={`absolute inset-y-0 w-1 rounded-full bg-brand ${line === "before" ? "-left-3" : "-right-3"}`} />
      )}
      {onLook && !moving && (
        <button
          type="button" tabIndex={button.tabIndex} onClick={onLook} aria-label={`Look closer: ${page.label}`} title="Look closer"
          className="absolute bottom-11 right-3.5 grid size-9 place-items-center rounded-[9px] border border-line bg-surface text-ink shadow-card hover:bg-tint lg:bottom-[50px] [@media(hover:hover)]:not-group-hover:not-group-focus-within:opacity-0"
        >
          <Maximize2 aria-hidden className="size-4" />
        </button>
      )}
    </div>
  );
}

const topOf = (element: HTMLElement) => element.getBoundingClientRect().top;

// The page under the pointer wins. Between pages, the nearest one does.
const underPointer: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length ? hits : closestCenter(args);
};

/**
 * Pages to choose from, and to move when `move` is given.
 * Arrow keys walk through the pages, Space toggles one, and Alt with an arrow key moves it.
 */
export default function PageGrid({ label, pages, className, onToggle, onLook, move }: PageGridProps) {
  const grid = useRef<HTMLDivElement>(null);
  const contextId = useId();
  const [focused, setFocused] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ active: string; over: string | null; group: string[] } | null>(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
  );
  const tabStop = pages.some((page) => page.id === focused) ? focused : pages[0]?.id;

  const onKeyDown = (event: React.KeyboardEvent) => {
    const buttons = [...grid.current!.querySelectorAll<HTMLElement>("[data-page-id]")];
    const index = buttons.indexOf(event.target as HTMLElement);
    if (index < 0 || event.ctrlKey || event.metaKey) return;

    if (event.altKey) {
      const step = ({ ArrowLeft: "earlier", ArrowUp: "earlier", ArrowRight: "later", ArrowDown: "later", Home: "start", End: "end" } as const)[event.key];
      if (!step || !move) return;
      event.preventDefault();
      move.onStep(pages[index].id, step);
      return;
    }
    const rowLength = buttons.filter((button) => Math.abs(topOf(button) - topOf(buttons[0])) < 2).length;
    const target = {
      ArrowLeft: index - 1, ArrowRight: index + 1, ArrowUp: index - rowLength, ArrowDown: index + rowLength,
      Home: 0, End: buttons.length - 1,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    buttons[target]?.focus();
  };

  const showsLine = drag?.over && !drag.group.includes(drag.over);
  const lineSide: Line = showsLine && landsAfter(pages, drag.active, drag.over!) ? "after" : "before";
  const place = pages.findIndex((page) => page.id === drag?.over) + 1;
  const carried = pages.filter((page) => drag?.group.includes(page.id));

  return (
    <DndContext
      id={contextId} sensors={sensors} collisionDetection={underPointer}
      onDragStart={({ active }) => setDrag({ active: `${active.id}`, over: null, group: move?.group(`${active.id}`) ?? [] })}
      onDragOver={({ over }) => setDrag((prev) => prev && { ...prev, over: over ? `${over.id}` : null })}
      onDragCancel={() => setDrag(null)}
      onDragEnd={({ active, over }) => {
        setDrag(null);
        if (over) move?.onDrop(`${active.id}`, `${over.id}`);
      }}
    >
      <div ref={grid} role="group" aria-label={label} onKeyDown={onKeyDown} className={`grid content-start ${className}`}>
        {pages.map((page) => (
          <Tile
            key={page.id} page={page} onLook={onLook && (() => onLook(page.id))} movable={Boolean(move)}
            moving={Boolean(drag?.group.includes(page.id))}
            line={showsLine && drag.over === page.id ? lineSide : null}
            tabIndex={page.id === tabStop ? 0 : -1}
            onFocus={() => setFocused(page.id)}
            onClick={(event) => onToggle(page.id, event.shiftKey)}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={null} className="pointer-events-none">
        {drag && (
          <span className="relative block">
            {carried.slice(0, 3).reverse().map((page, index, stack) => (
              <span
                key={page.id} className="absolute inset-x-0 top-0 rounded-[3px] shadow-float outline-3 outline-brand"
                style={{ rotate: `${(stack.length - 1 - index) * 5 - 2}deg` }}
              >
                <PagePicture preview={page.preview} rotation={page.rotation} />
                {page.overlay}
              </span>
            ))}
            <span className="absolute -left-2 -top-9 whitespace-nowrap rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-on-brand">
              {count(carried.length, "page")}{showsLine ? `, place ${lineSide} number ${place}` : ""}
            </span>
          </span>
        )}
      </DragOverlay>
    </DndContext>
  );
}
