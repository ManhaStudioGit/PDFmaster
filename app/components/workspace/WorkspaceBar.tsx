import Link from "next/link";
import { ArrowLeft, ChevronDown, CircleUserRound, HardDrive, Moon, Search, Sun } from "lucide-react";
import { SignInButton, UserButton, useAuth } from "@clerk/nextjs";
import { useEffect, useState } from "react";
import { IconButton } from "../ui/Button";
import ToolIcon from "../ui/ToolIcon";
import ToolFinder from "./ToolFinder";
import { isTyping } from "../../lib/keyboard";
import type { Tool } from "../../lib/tools";
import { useTheme } from "../../lib/useTheme";

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 rounded font-heading text-[19px] font-bold tracking-tight">
      <svg aria-hidden="true" width="22" height="26" viewBox="0 0 22 26">
        <path d="M0 2a2 2 0 0 1 2-2H13L22 9V24a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2Z" fill="var(--ui-brand)" />
        <path d="M13 0V7a2 2 0 0 0 2 2H22Z" fill="var(--ui-mark)" />
      </svg>
      PDFMaster
    </Link>
  );
}

/** `children` are extra buttons for small screens, such as undo. */
export default function WorkspaceBar({ tool, children }: { tool: Tool; children?: React.ReactNode }) {
  const { isSignedIn } = useAuth();
  const { theme, toggle } = useTheme();
  const [finderOpen, setFinderOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || isTyping(event.target)) return;
      event.preventDefault();
      setFinderOpen(true);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <header className="flex h-[60px] flex-none items-center gap-0.5 border-b border-line bg-surface px-1.5 lg:h-16 lg:gap-3 lg:px-5">
      <Link href="/" aria-label="Back to all tools" className="grid size-11 place-items-center rounded-[10px] hover:bg-tint lg:hidden">
        <ArrowLeft aria-hidden className="size-5" />
      </Link>
      <div className="hidden lg:block"><Logo /></div>
      <span aria-hidden className="ml-1 hidden h-7 w-px bg-line lg:block" />
      <h1 className="min-w-0">
        <button
          type="button" aria-haspopup="dialog" onClick={() => setFinderOpen(true)}
          className="flex h-11 items-center gap-2 rounded-[10px] px-1.5 font-heading text-lg font-bold tracking-tight hover:bg-tint"
        >
          <ToolIcon name={tool.icon} size={32} />
          <span className="truncate">{tool.name}</span>
          <ChevronDown aria-hidden className="size-[17px] flex-none text-muted" />
        </button>
      </h1>
      <span className="flex-1" />
      {children}
      <span className="hidden items-center gap-2 text-sm font-medium text-muted lg:flex">
        <HardDrive aria-hidden className="size-[17px]" />
        Files stay on this device
      </span>
      <button
        type="button" aria-haspopup="dialog" onClick={() => setFinderOpen(true)}
        className="hidden h-11 w-52 items-center gap-2 rounded-[10px] border border-control bg-page pl-3 pr-2 text-sm text-muted hover:bg-tint lg:flex"
      >
        <Search aria-hidden className="size-[17px]" />
        <span className="flex-1 text-left">Find a tool</span>
        <kbd aria-hidden className="rounded-md border border-line bg-surface px-2 py-0.5 text-[13px] font-semibold">/</kbd>
      </button>
      <IconButton label={theme === "dark" ? "Use light colors" : "Use dark colors"} icon={theme === "dark" ? Sun : Moon} onClick={toggle} className={children ? "max-lg:hidden" : ""} />
      <span className="hidden size-11 place-items-center lg:grid">
        {isSignedIn ? <UserButton /> : (
          <SignInButton mode="modal">
            <IconButton label="Sign in" icon={CircleUserRound} />
          </SignInButton>
        )}
      </span>
      <ToolFinder open={finderOpen} onClose={() => setFinderOpen(false)} currentHref={tool.href} />
    </header>
  );
}
