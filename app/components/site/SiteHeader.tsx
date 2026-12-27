"use client";

import { SignInButton, SignUpButton, UserButton, useAuth } from "@clerk/nextjs";
import { Menu, Moon, Search, Sun } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import Button, { IconButton, buttonClass } from "../ui/Button";
import Dialog from "../ui/Dialog";
import Logo from "../ui/Logo";
import ToolFinder from "../workspace/ToolFinder";
import { CATEGORIES, categoryHref, type CategorySlug } from "../../lib/categories";
import { useTheme } from "../../lib/useTheme";

const link = "flex min-h-11 min-w-7 items-center justify-center whitespace-nowrap rounded-[10px] px-3 font-medium hover:bg-tint lg:max-xl:px-1 lg:max-xl:text-[15px]";

/** `current` is the category the page belongs to, or the pricing page. */
export default function SiteHeader({ current }: { current?: CategorySlug | "pricing" }) {
  const { isSignedIn } = useAuth();
  const { theme, toggle } = useTheme();
  const [finderOpen, setFinderOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const themeLabel = theme === "dark" ? "Use light colors" : "Use dark colors";
  const ThemeIcon = theme === "dark" ? Sun : Moon;

  return (
    <header className="page-width flex h-16 items-center gap-1 lg:h-[76px]">
      <Logo />
      <nav aria-label="Main" className="ml-4 hidden lg:flex lg:max-xl:ml-1">
        {CATEGORIES.map(({ slug, name }) => (
          <Link key={slug} href={categoryHref(slug)} aria-current={slug === current ? "true" : undefined} className={`${link} aria-[current]:font-bold`}>{name}</Link>
        ))}
        <Link href="/pricing" aria-current={current === "pricing" ? "page" : undefined} className={`${link} aria-[current]:font-bold`}>Pricing</Link>
      </nav>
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
      <IconButton label="Open menu" icon={Menu} aria-haspopup="dialog" onClick={() => setMenuOpen(true)} className="-mr-2 lg:hidden" />

      <ToolFinder open={finderOpen} onClose={() => setFinderOpen(false)} />
      <Dialog title="Menu" shape="sheet" open={menuOpen} onClose={() => setMenuOpen(false)}>
        <nav aria-label="Main" className="grid grid-cols-2 gap-2.5">
          {CATEGORIES.map(({ slug, name, icon: Icon }) => (
            <Link
              key={slug} href={categoryHref(slug)} onClick={() => setMenuOpen(false)} aria-current={slug === current ? "true" : undefined}
              className="flex min-h-14 items-center gap-3 rounded-xl border border-line px-3.5 font-semibold hover:bg-tint aria-[current]:border-brand aria-[current]:bg-tint"
            >
              <Icon aria-hidden className="size-[22px] text-accent" />{name}
            </Link>
          ))}
        </nav>
        <div className="mt-5 flex flex-col gap-2.5 border-t border-line pt-5">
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
