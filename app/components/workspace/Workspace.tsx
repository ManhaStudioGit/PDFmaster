"use client";

import { Download, HardDrive, LoaderCircle, Redo2, SlidersHorizontal, TriangleAlert, Undo2, type LucideIcon } from "lucide-react";
import { createContext, use, useState } from "react";
import Button, { IconButton } from "../ui/Button";
import Chip from "../ui/Chip";
import Dialog from "../ui/Dialog";
import ThemeButton from "../ui/ThemeButton";
import WorkspaceBar from "./WorkspaceBar";
import { useUndoKeys } from "../../lib/keyboard";
import type { Tool } from "../../lib/tools";

export type History = { canUndo: boolean; canRedo: boolean; undo: () => void; redo: () => void };

export function HistoryButtons({ history, className = "" }: { history: History; className?: string }) {
  return (
    <div className={`flex ${className}`}>
      <IconButton label="Undo" icon={Undo2} disabled={!history.canUndo} onClick={history.undo} />
      <IconButton label="Redo" icon={Redo2} disabled={!history.canRedo} onClick={history.redo} />
    </div>
  );
}

/** The window-filling frame every tool shares. */
export function Workspace({ tool, children, barButtons, compact }: {
  tool: Tool;
  compact?: boolean;
  children: React.ReactNode;
  barButtons?: React.ReactNode;
}) {
  return (
    <div className="relative flex h-screen flex-col overflow-hidden bg-page supports-[height:100dvh]:h-dvh">
      <WorkspaceBar tool={tool} compact={compact}>{barButtons}</WorkspaceBar>
      {children}
    </div>
  );
}

type WorkAreaProps = {
  tool: Tool;
  /** Left out by tools with nothing to undo. */
  history?: History;
  /** Shown on the right, and behind the options button on small screens. */
  settings: React.ReactNode;
  actions: React.ReactNode;
  saving: boolean;
  /** The few most used settings, kept in view on small screens. */
  quick?: React.ReactNode;
  /** On small screens the settings follow below the work, and all of it scrolls together. */
  settingsBelow?: boolean;
  children: React.ReactNode;
};

/** Opens the settings on small screens, where they are not in view. */
const OpenOptions = createContext<(() => void) | null>(null);

const nothing = () => {};
const NO_HISTORY: History = { canUndo: false, canRedo: false, undo: nothing, redo: nothing };

/** The frame while pages are being arranged: panes, settings and the action bar. */
export function WorkArea({ tool, history, settings, actions, saving, quick, settingsBelow = false, children }: WorkAreaProps) {
  const [optionsOpen, setOptionsOpen] = useState(false);
  useUndoKeys(history ?? NO_HISTORY, history !== undefined && !saving);

  return (
    <Workspace tool={tool} barButtons={history && <div inert={saving} className="flex"><HistoryButtons history={history} /></div>}>
      {settingsBelow && (
        <div className="flex-none border-b border-line bg-surface px-4 py-2.5 md:hidden"><Chip kind="success" icon={HardDrive}>On your device</Chip></div>
      )}
      <div inert={saving} className={`relative flex min-h-0 flex-1 ${settingsBelow ? "max-md:flex-col max-md:overflow-y-auto" : ""}`}>
        {children}
        <aside
          aria-label="Settings"
          className={`w-[300px] flex-none flex-col gap-9 overflow-y-auto border-l border-line bg-surface p-6 md:flex lg:w-[344px] lg:p-7 ${settingsBelow ? "flex max-md:w-full max-md:overflow-visible max-md:border-0 max-md:px-4" : "hidden"}`}
        >
          {settings}
        </aside>
      </div>
      {quick && <section aria-label="Quick settings" inert={saving} className="flex flex-none flex-col gap-3 border-t border-line bg-surface px-4 py-3 md:hidden">{quick}</section>}
      <OpenOptions value={settingsBelow || saving ? null : () => setOptionsOpen(true)}>{actions}</OpenOptions>
      <Dialog title="Options" shape="sheet" open={optionsOpen} onClose={() => setOptionsOpen(false)}>
        <div className="flex flex-col gap-6">
          {settings}
          <div className="border-t border-line pt-5"><ThemeButton /></div>
        </div>
      </Dialog>
    </Workspace>
  );
}

/** Always visible: what will happen, and one main action. */
export function ActionBar({ name, detail, children }: { name: string; detail: React.ReactNode; children: React.ReactNode }) {
  const openOptions = use(OpenOptions);
  return (
    <section
      aria-label="Actions"
      className="on-bar flex flex-none flex-col gap-2 bg-bar px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3 text-white md:h-20 md:flex-row md:items-center md:gap-3.5 md:px-6 md:py-0"
    >
      <div className="flex min-h-8 min-w-0 items-center gap-2 md:flex-1">
        <div className="flex min-w-0 flex-1 items-baseline justify-between gap-4 md:block">
          <p className="truncate font-semibold">{name}</p>
          <p role="status" className="flex-none text-sm text-bar-soft">{detail}</p>
        </div>
        {openOptions && <IconButton label="Options" icon={SlidersHorizontal} aria-haspopup="dialog" onClick={openOptions} className="-mr-2 hover:bg-white/10 md:hidden" />}
      </div>
      <div className="flex gap-3">{children}</div>
    </section>
  );
}

type SaveButtonProps = {
  icon?: LucideIcon;
  saving: boolean;
  progress: { done: number; total: number } | null;
  disabled?: boolean;
  /** What the progress counts. "%" shows it as a share. */
  unit?: string;
  onClick: () => void;
  children: React.ReactNode;
};

/** The main action of a tool. It shows how far a long save has come. */
export function SaveButton({ icon = Download, saving, progress, disabled = false, unit = "Page", onClick, children }: SaveButtonProps) {
  return (
    <Button kind="bar" icon={saving ? undefined : icon} disabled={disabled || saving} onClick={onClick} className={mainAction}>
      {saving
        ? <><LoaderCircle aria-hidden className="size-5 animate-spin" />{!progress ? "Saving" : unit === "%" ? `${Math.floor((progress.done / progress.total) * 100)}%` : `${unit} ${progress.done} of ${progress.total}`}</>
        : children}
    </Button>
  );
}

export const mainAction = "min-h-[54px] flex-1 px-3 text-[17px] md:min-h-[52px] md:flex-none md:px-6";
/** A second action, which small screens keep in the options sheet. */
export const secondAction = "max-md:hidden";

/** Something good to know, below the settings. */
export function Tip({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return <p className="flex gap-2.5 text-sm text-muted"><Icon aria-hidden className="size-[18px] flex-none text-accent" /><span>{children}</span></p>;
}

/** Something to check or think about first. */
export function Warning({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-2.5 rounded-xl bg-warning-tint p-3.5 text-[15px] leading-snug text-ink">
      <TriangleAlert aria-hidden className="mt-0.5 size-[18px] flex-none text-warning" /><div>{children}</div>
    </div>
  );
}

export function PanelTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="font-heading text-lg font-bold leading-tight tracking-tight">{children}</h2>;
}

/** The row of controls above the document. */
export function CanvasBar({ children }: { children: React.ReactNode }) {
  return <div className="flex h-16 flex-none items-center gap-2.5 px-4 lg:px-6">{children}</div>;
}

/** What will be done to which pages, above the grid. */
export function PageTools({ label, title, children }: { label: string; title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-none justify-center px-4 pb-1 pt-4 lg:px-7 lg:pt-6">
      <div role="toolbar" aria-label={label} className="flex min-w-0 max-w-full items-center gap-0.5 rounded-[14px] border border-line bg-surface p-1.5 pl-3 max-md:w-full lg:pl-[18px]">
        <p role="status" className="mr-1 min-w-0 flex-1 truncate font-semibold lg:mr-3">{title}</p>
        {children}
      </div>
    </div>
  );
}

/** A button in `PageTools`. Its words show where there is room, which is later in a `crowded` row. */
export function PageToolButton({ icon: Icon, label, className = "", crowded = false, ...props }: { icon: LucideIcon; label: string; crowded?: boolean } & Omit<React.ComponentProps<"button">, "children">) {
  return (
    <button
      type="button" aria-label={label} title={label} {...props}
      className={`flex min-h-11 min-w-11 flex-none items-center justify-center gap-2 rounded-[10px] font-semibold hover:bg-tint disabled:pointer-events-none disabled:opacity-40 lg:px-3 ${className}`}
    >
      <Icon aria-hidden className="size-5 flex-none lg:size-[18px]" /><span className={crowded ? "max-[1500px]:hidden" : "max-lg:hidden"}>{label}</span>
    </button>
  );
}

/** One line of "Your new PDF". */
export function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3 border-b border-line py-3">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-semibold">{children}</dd>
    </div>
  );
}
