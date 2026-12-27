"use client";

import { SignInButton, SignUpButton, UserButton, useAuth } from "@clerk/nextjs";
import { ChevronDown, Menu, Moon, Search, Sun } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Button, { IconButton, buttonClass } from "../components/ui/Button";
import Dialog from "../components/ui/Dialog";
import Logo from "../components/ui/Logo";
import ToolIcon from "../components/ui/ToolIcon";
import ToolFinder from "../components/workspace/ToolFinder";
import { TOOL_GROUPS } from "../lib/tools";
import { useTheme } from "../lib/useTheme";

const onDark = "text-white hover:bg-white/10";
const barLink = `flex min-h-11 items-center rounded-[10px] px-3 font-medium ${onDark}`;

function ToolMenus() {
  const nav = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!nav.current?.contains(event.target as Node)) setOpen(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  return (
    <nav
      ref={nav} aria-label="Tools" className="ml-4 hidden gap-1 lg:flex"
      onBlur={(event) => event.relatedTarget && !event.currentTarget.contains(event.relatedTarget) && setOpen(null)}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        nav.current?.querySelector<HTMLElement>("[aria-expanded=true]")?.focus();
        setOpen(null);
      }}
    >
      {TOOL_GROUPS.map(({ title, tools }) => (
        <div key={title} className="relative">
          <button type="button" aria-expanded={open === title} onClick={() => setOpen(open === title ? null : title)} className={`${barLink} gap-1.5`}>
            {title}<ChevronDown aria-hidden className="size-4 text-bar-muted" />
          </button>
          {open === title && (
            <ul className="absolute left-0 top-full z-20 mt-2 w-72 rounded-2xl border border-line bg-surface p-2 text-ink shadow-float">
              {tools.map((tool) => (
                <li key={tool.href}>
                  <Link href={tool.href} onClick={() => setOpen(null)} className="flex items-center gap-3 rounded-xl p-2 hover:bg-tint">
                    <ToolIcon name={tool.icon} size={34} />
                    <span>
                      <span className="block font-semibold">{tool.name}</span>
                      <span className="block text-sm text-muted">{tool.description}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </nav>
  );
}

export default function HomeHeader() {
  const { isSignedIn } = useAuth();
  const { theme, toggle } = useTheme();
  const [finderOpen, setFinderOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const themeLabel = theme === "dark" ? "Use light colors" : "Use dark colors";
  const ThemeIcon = theme === "dark" ? Sun : Moon;

  return (
    <header className="flex h-[60px] items-center gap-1 lg:h-[76px]">
      <Logo onDark />
      <ToolMenus />
      <span className="flex-1" />
      <IconButton label="Find a tool" icon={Search} onClick={() => setFinderOpen(true)} className={`${onDark} lg:hidden`} />
      <IconButton label="Open menu" icon={Menu} onClick={() => setMenuOpen(true)} className={`${onDark} -mr-2 lg:hidden`} />
      <div className="hidden items-center gap-1 lg:flex">
        <IconButton label={themeLabel} icon={ThemeIcon} onClick={toggle} className={onDark} />
        {isSignedIn ? (
          <>
            <Link href="/dashboard" className={barLink}>Dashboard</Link>
            <UserButton />
          </>
        ) : (
          <>
            <SignInButton mode="modal"><button type="button" className={barLink}>Sign in</button></SignInButton>
            <SignUpButton mode="modal"><Button kind="bar-quiet">Create account</Button></SignUpButton>
          </>
        )}
      </div>

      <ToolFinder open={finderOpen} onClose={() => setFinderOpen(false)} />
      <Dialog title="Menu" shape="sheet" open={menuOpen} onClose={() => setMenuOpen(false)}>
        <div className="flex flex-col gap-2.5">
          {isSignedIn ? (
            <div className="flex items-center gap-4">
              <Link href="/dashboard" className={buttonClass("primary", "flex-1")}>Dashboard</Link>
              <UserButton />
            </div>
          ) : (
            // Clerk opens its own window, which can't show above an open dialog.
            <div className="flex gap-2.5" onClickCapture={() => setMenuOpen(false)}>
              <SignInButton mode="modal"><Button className="flex-1">Sign in</Button></SignInButton>
              <SignUpButton mode="modal"><Button kind="primary" className="flex-1">Create account</Button></SignUpButton>
            </div>
          )}
          <Button icon={ThemeIcon} onClick={toggle}>{themeLabel}</Button>
          <Link href="/contact" className={buttonClass("quiet")}>Contact</Link>
        </div>
      </Dialog>
    </header>
  );
}
