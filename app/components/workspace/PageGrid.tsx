import {
  DndContext, DragOverlay, MouseSensor, TouchSensor, closestCenter, pointerWithin,
  useDraggable, useDroppable, useSensor, useSensors, type CollisionDetection,
} from "@dnd-kit/core";
import { useId, useRef, useState } from "react";
import { PagePicture, PageSlot, SelectedCorner } from "./PageFrame";
import { count, landsAfter, type Step } from "../../lib/pageOrder";
import type { PagePreview } from "../../lib/pdfjs";

export type GridPage = {
  id: string;
  preview?: PagePreview;
  rotation?: number;
  /** Read aloud, for example "Page 3, turned 90° right". */
  label: string;
  caption: React.ReactNode;
  /** Leave out when the grid shows pages instead of choosing them. */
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
  /** Put each page on a card on small screens, for grids with few columns. */
  cards?: boolean;
  onToggle: (id: string, range: boolean) => void;
  move?: {
    /** The pages that travel along when this one is dragged. */
    group: (id: string) => string[];
    onDrop: (activeId: string, overId: string) => void;
    onStep: (id: string, step: Step) => void;
  };
};

type Line = "before" | "after" | null;

function Tile({ page, cards, movable, line, moving, ...button }: {
  page: GridPage;
  cards: boolean;
  movable: boolean;
  line: Line;
  moving: boolean;
} & React.ComponentProps<"button">) {
  const draggable = useDraggable({ id: page.id, disabled: !movable });
  const droppable = useDroppable({ id: page.id, disabled: !movable });
  const { onMouseDown, onTouchStart } = draggable.listeners ?? {};
  const card = `max-lg:rounded-2xl max-lg:p-3 ${page.selected ? "max-lg:border-brand max-lg:bg-tint" : "max-lg:border-line max-lg:bg-surface"}`;

  return (
    <button
      {...button}
      ref={(element) => { draggable.setNodeRef(element); droppable.setNodeRef(element); }}
      type="button" data-page-id={page.id} aria-label={page.label} aria-pressed={page.selected} aria-current={page.selected === undefined && page.current ? "page" : undefined}
      onMouseDown={onMouseDown as React.MouseEventHandler} onTouchStart={onTouchStart as React.TouchEventHandler}
      className={`relative flex min-w-0 touch-manipulation select-none flex-col items-center gap-1.5 border-2 rounded-lg p-1 [-webkit-touch-callout:none] ${page.current ? "border-ink" : "border-transparent"} ${cards ? card : ""}`}
    >
      {line && (
        <span aria-hidden className={`absolute bottom-6 top-0 w-1 rounded-full bg-mark ${line === "before" ? "-left-2.5" : "-right-2.5"}`} />
      )}
      {moving
        ? <span className="block aspect-[1/1.414] w-full rounded border-2 border-dashed border-control" />
        : (
          <PageSlot preview={page.preview} rotation={page.rotation} className={`shadow-card ${page.faint ? "opacity-40" : ""}`}>
            {page.overlay}
            {page.selected && <SelectedCorner />}
          </PageSlot>
        )}
      <span className="flex min-h-6 max-w-full flex-wrap items-center justify-center gap-x-1.5 text-sm font-semibold">
        {moving ? <span className="font-normal text-muted">Moving</span> : page.caption}
      </span>
    </button>
  );
}

// The page under the pointer wins. Between pages, the nearest one does.
const underPointer: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length ? hits : closestCenter(args);
};

/**
 * Pages to choose from, and to move when `move` is given.
 * Arrow keys walk through the pages, Space toggles one, and Alt with an arrow key moves it.
 */
export default function PageGrid({ label, pages, className, cards = false, onToggle, move }: PageGridProps) {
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
    const rowLength = buttons.filter((button) => button.offsetTop === buttons[0].offsetTop).length;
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
            key={page.id} page={page} cards={cards} movable={Boolean(move)}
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
