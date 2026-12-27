"use client";

import { SignInButton, SignUpButton, UserButton, useAuth } from "@clerk/nextjs";
import { Menu, Moon, Search, Sun } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import Button, { IconButton, buttonClass } from "../ui/Button";
import Dialog from "../ui/Dialog";
import Logo from "../ui/Logo";
import ToolFinder from "../workspace/ToolFinder";
import MainMenu from "./MainMenu";
import SmallMenu from "./SmallMenu";
import type { CategorySlug } from "../../lib/categories";
import { useTheme } from "../../lib/useTheme";

const link = "flex min-h-11 min-w-7 items-center justify-center whitespace-nowrap rounded-[10px] px-3 font-medium hover:bg-tint";

/** Something in the navigation: a category, or the pricing page. */
export type Place = CategorySlug | "pricing";

/** Stays at the top of the window. `current` is where the page belongs. */
export default function SiteHeader({ current }: { current?: Place }) {
  const { isSignedIn } = useAuth();
  const { theme, toggle } = useTheme();
  const [finderOpen, setFinderOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const themeLabel = theme === "dark" ? "Use light colors" : "Use dark colors";
  const ThemeIcon = theme === "dark" ? Sun : Moon;

  return (
    <header className="sticky top-0 z-40 flex-none border-b border-line bg-page/95 backdrop-blur-md">
      <div className="page-width flex h-[68px] items-center gap-1 lg:h-[84px]">
      <Logo />
      <MainMenu current={current} />
      <span className="flex-1" />
      <IconButton label="Find a tool" icon={Search} onClick={() => setFinderOpen(true)} />
      <div className="hidden items-center gap-1 md:flex">
        <IconButton label={themeLabel} icon={ThemeIcon} onClick={toggle} className="max-lg:hidden" />
        {isSignedIn ? (
          <>
            <Link href="/dashboard" className={link}>Dashboard</Link>
            <UserButton />
          </>
        ) : (
          <>
            <SignInButton mode="modal"><button type="button" className={`${link} max-lg:hidden`}>Sign in</button></SignInButton>
            <SignUpButton mode="modal"><Button>Create account</Button></SignUpButton>
          </>
        )}
      </div>
      <IconButton label="Open menu" icon={Menu} aria-haspopup="dialog" onClick={() => setMenuOpen(true)} className="-mr-2 xl:hidden" />
      </div>

      <ToolFinder open={finderOpen} onClose={() => setFinderOpen(false)} />
      <Dialog title="Menu" shape="sheet" open={menuOpen} onClose={() => setMenuOpen(false)}>
        <SmallMenu current={current} onClose={() => setMenuOpen(false)} />
        <div className="mt-7 flex flex-col gap-3">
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
          <div className="flex gap-2.5 *:flex-1">
            <Link href="/pricing" onClick={() => setMenuOpen(false)} aria-current={current === "pricing" ? "page" : undefined} className={buttonClass("quiet")}>Pricing</Link>
            <Link href="/contact" className={buttonClass("quiet")}>Contact</Link>
          </div>
        </div>
      </Dialog>
    </header>
  );
}
