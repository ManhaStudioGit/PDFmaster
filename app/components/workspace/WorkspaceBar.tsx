import Link from "next/link";
import { ArrowLeft, CircleUserRound, HardDrive, LayoutGrid, Moon, Sun } from "lucide-react";
import { SignInButton, UserButton, useAuth } from "@clerk/nextjs";
import { useEffect, useState } from "react";
import Button, { IconButton } from "../ui/Button";
import Chip from "../ui/Chip";
import Logo from "../ui/Logo";
import ToolIcon from "../ui/ToolIcon";
import ToolFinder from "./ToolFinder";
import { CATEGORIES, categoryHref } from "../../lib/categories";
import { isTyping } from "../../lib/keyboard";
import type { Tool } from "../../lib/tools";
import { useTheme } from "../../lib/useTheme";

/** `children` are extra buttons, such as undo. */
export default function WorkspaceBar({ tool, compact = false, children }: {
  tool: Tool;
  /** Leaves out the tool's name on small screens to make room. */
  compact?: boolean;
  children?: React.ReactNode;
}) {
  const { isSignedIn } = useAuth();
  const { theme, toggle } = useTheme();
  const [finderOpen, setFinderOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || isTyping(event.target)) return;
      if (document.querySelector("dialog[open]")) return;
      event.preventDefault();
      setFinderOpen(true);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <header className="flex h-16 flex-none items-center gap-1 border-b border-line bg-surface px-2 md:px-5">
      <Link href={categoryHref(tool.category)} aria-label={`Back to ${CATEGORIES.find(({ slug }) => slug === tool.category)!.name} tools`} className="grid size-11 flex-none place-items-center rounded-[10px] hover:bg-tint lg:hidden">
        <ArrowLeft aria-hidden className="size-5" />
      </Link>
      <Logo className="max-lg:hidden" />
      <div className={`min-w-0 items-center gap-3 lg:ml-7 ${compact ? "hidden lg:flex" : "ml-1 flex"}`}>
        <span className="hidden md:flex"><ToolIcon icon={tool.icon} material={tool.material} size={36} /></span>
        <h1 className="truncate font-heading text-xl font-bold tracking-tight">{tool.name}</h1>
        <Chip kind="success" icon={HardDrive} className="max-md:hidden">On your device</Chip>
      </div>
      {compact && <h1 className="sr-only lg:hidden">{tool.name}</h1>}
      <span className="flex-1" />
      {children}
      <IconButton label={theme === "dark" ? "Use light colors" : "Use dark colors"} icon={theme === "dark" ? Sun : Moon} onClick={toggle} className={children ? "max-md:hidden" : ""} />
      <span className="hidden size-11 place-items-center lg:grid">
        {isSignedIn ? <UserButton /> : (
          <SignInButton mode="modal">
            <IconButton label="Sign in" icon={CircleUserRound} />
          </SignInButton>
        )}
      </span>
      <Button icon={LayoutGrid} aria-haspopup="dialog" onClick={() => setFinderOpen(true)} className="ml-1 max-lg:hidden">All tools</Button>
      <ToolFinder open={finderOpen} onClose={() => setFinderOpen(false)} currentHref={tool.href} />
    </header>
  );
}
