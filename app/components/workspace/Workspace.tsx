"use client";

import { Ellipsis, FileText, LoaderCircle, Moon, Redo2, Sun, Undo2, type LucideIcon } from "lucide-react";
import { useState } from "react";
import Button, { IconButton } from "../ui/Button";
import Dialog from "../ui/Dialog";
import WorkspaceBar from "./WorkspaceBar";
import { useUndoKeys } from "../../lib/keyboard";
import type { Tool } from "../../lib/tools";
import { useTheme } from "../../lib/useTheme";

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
    <div className="ui relative flex h-screen flex-col overflow-hidden bg-page text-[15px] leading-normal text-ink supports-[height:100dvh]:h-dvh">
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
  children: React.ReactNode;
};

const nothing = () => {};
const NO_HISTORY: History = { canUndo: false, canRedo: false, undo: nothing, redo: nothing };

/** The frame while pages are being arranged: panes, settings and the action bar. */
export function WorkArea({ tool, history, settings, actions, saving, quick, children }: WorkAreaProps) {
  const [optionsOpen, setOptionsOpen] = useState(false);
  const { theme, toggle } = useTheme();
  useUndoKeys(history ?? NO_HISTORY, history !== undefined && !saving);

  return (
    <Workspace
      tool={tool}
      barButtons={(
        <div className="flex lg:hidden" inert={saving}>
          {history && <IconButton label="Undo" icon={Undo2} disabled={!history.canUndo} onClick={history.undo} />}
          <IconButton label="Options" icon={Ellipsis} aria-haspopup="dialog" onClick={() => setOptionsOpen(true)} />
        </div>
      )}
    >
      <div inert={saving} className="relative flex min-h-0 flex-1">
        {children}
        <aside aria-label="Settings" className="hidden w-[308px] flex-none flex-col gap-6 overflow-y-auto border-l border-line bg-surface p-6 lg:flex">
          {settings}
        </aside>
      </div>
      {quick && <section aria-label="Quick settings" inert={saving} className="flex flex-none flex-col gap-3 border-t border-line bg-surface px-4 py-3 lg:hidden">{quick}</section>}
      {actions}
      <Dialog title="Options" shape="sheet" open={optionsOpen} onClose={() => setOptionsOpen(false)}>
        <div className="flex flex-col gap-6">
          {settings}
          <div className="flex flex-wrap gap-2 border-t border-line pt-5">
            {history && <Button icon={Redo2} disabled={!history.canRedo} onClick={history.redo}>Redo</Button>}
            <Button icon={theme === "dark" ? Sun : Moon} onClick={toggle}>{theme === "dark" ? "Light colors" : "Dark colors"}</Button>
          </div>
        </div>
      </Dialog>
    </Workspace>
  );
}

/** Always visible: which file, what will happen, and one main action. */
export function ActionBar({ name, detail, children }: { name: string; detail: string; children: React.ReactNode }) {
  return (
    <section
      aria-label="Actions"
      className="on-bar flex flex-none flex-col gap-3 bg-bar px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3.5 text-white lg:h-[76px] lg:flex-row lg:items-center lg:gap-5 lg:py-0 lg:pl-6 lg:pr-5"
    >
      <div className="flex min-w-0 items-center gap-3 lg:flex-1">
        <FileText aria-hidden className="hidden size-6 flex-none text-bar-brand lg:block" />
        <div className="flex min-w-0 flex-1 items-baseline justify-between gap-4 lg:block">
          <p className="truncate text-sm text-bar-muted lg:text-[15px] lg:font-semibold lg:text-white">{name}</p>
          <p role="status" className="flex-none text-sm font-semibold lg:font-normal lg:text-bar-muted">{detail}</p>
        </div>
      </div>
      <div className="flex gap-3">{children}</div>
    </section>
  );
}

type SaveButtonProps = {
  icon: LucideIcon;
  saving: boolean;
  progress: { done: number; total: number } | null;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
};

/** The main action of a tool. It shows how far a long save has come. */
export function SaveButton({ icon, saving, progress, disabled = false, onClick, children }: SaveButtonProps) {
  return (
    <Button kind="bar" icon={saving ? undefined : icon} disabled={disabled || saving} onClick={onClick} className={mainAction}>
      {saving
        ? <><LoaderCircle aria-hidden className="size-5 animate-spin" />{progress ? `Page ${progress.done} of ${progress.total}` : "Saving"}</>
        : children}
    </Button>
  );
}

export const mainAction = "min-h-[54px] flex-1 px-3 lg:px-6 text-[17px] lg:min-h-12 lg:flex-none lg:text-base";
/** A second action, which small screens keep in the options sheet. */
export const secondAction = "max-lg:hidden lg:min-h-12";

export function PanelTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="font-heading text-[17px] font-bold tracking-tight">{children}</h2>;
}

/** The row of controls above the document. */
export function CanvasBar({ children }: { children: React.ReactNode }) {
  return <div className="flex h-16 flex-none items-center gap-2.5 px-4 lg:px-6">{children}</div>;
}

/** Buttons that float over the document and act on the chosen pages. */
export function FloatingTools({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="toolbar" aria-label={label} className="pointer-events-auto flex max-w-full gap-0.5 overflow-x-auto rounded-[14px] border border-line bg-surface p-1.5 shadow-float">
      {children}
    </div>
  );
}
