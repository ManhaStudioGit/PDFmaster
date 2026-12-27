"use client";

import { SignInButton, useUser } from "@clerk/nextjs";
import { ChartNoAxesColumn, CreditCard, LayoutDashboard, LifeBuoy, SlidersHorizontal, Star, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import SiteFooter from "../components/site/SiteFooter";
import SiteHeader from "../components/site/SiteHeader";
import Logo from "../components/ui/Logo";

const PLACES = [
  { href: "/dashboard", name: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/usage", name: "Usage", icon: ChartNoAxesColumn },
  { href: "/dashboard/favorites", name: "Favorites", icon: Star },
  { href: "/dashboard/plan", name: "Plan and billing", icon: CreditCard },
  { href: "/dashboard/preferences", name: "Preferences", icon: SlidersHorizontal },
  { href: "/dashboard/profile", name: "Profile and security", icon: UserRound },
];

function Person() {
  const { user } = useUser();
  if (!user) {
    return (
      <SignInButton mode="modal">
        <button type="button" className="flex min-h-14 w-full items-center gap-3 rounded-xl px-3 text-left hover:bg-white/10">
          <span className="grid size-9 flex-none place-items-center rounded-full bg-bar-chip"><UserRound aria-hidden className="size-[18px]" /></span>
          <span><span className="block font-semibold">Sign in</span><span className="block text-sm text-bar-soft">You are a guest</span></span>
        </button>
      </SignInButton>
    );
  }
  const name = user.fullName || user.primaryEmailAddress?.emailAddress || "Your account";
  return (
    <Link href="/dashboard/profile" className="flex min-h-14 items-center gap-3 rounded-xl px-3 hover:bg-white/10">
      <span aria-hidden className="grid size-9 flex-none place-items-center rounded-full bg-bar-brand font-semibold uppercase">{name[0]}</span>
      <span className="min-w-0"><span className="block truncate font-semibold">{name}</span><span className="block text-sm text-bar-soft">Free plan</span></span>
    </Link>
  );
}

/** The pages of the dashboard: a navy side on large screens, the usual header and a row of links on small ones. */
export default function DashboardFrame({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <aside className="on-bar sticky top-0 flex h-dvh w-[264px] flex-none flex-col gap-9 overflow-y-auto bg-bar-ink p-5 text-white max-lg:hidden">
        <Logo className="ml-2.5 mt-1.5" />
        <nav aria-label="Dashboard" className="flex flex-1 flex-col gap-2">
          {[...PLACES, { href: "/contact", name: "Support", icon: LifeBuoy }].map(({ href, name, icon: Icon }) => (
            <Link
              key={href} href={href} aria-current={href === path ? "page" : undefined}
              className="flex min-h-11 items-center gap-3 rounded-[10px] px-3 font-medium text-bar-soft hover:bg-white/10 hover:text-white aria-[current]:bg-bar-chip aria-[current]:font-semibold aria-[current]:text-white"
            >
              <Icon aria-hidden className="size-[19px]" />{name}
            </Link>
          ))}
        </nav>
        <Person />
      </aside>
      <div className="contents lg:hidden">
        <SiteHeader />
        <nav aria-label="Dashboard" className="flex gap-2 overflow-x-auto border-b border-line px-4 py-3.5 [scrollbar-width:none] md:px-8">
          {PLACES.map(({ href, name, icon: Icon }) => (
            <Link
              key={href} href={href} aria-current={href === path ? "page" : undefined}
              className="flex min-h-11 flex-none items-center gap-2 rounded-xl border border-line bg-surface px-3.5 font-medium aria-[current]:border-brand aria-[current]:bg-tint aria-[current]:font-semibold"
            >
              <Icon aria-hidden className="size-[18px]" />{name}
            </Link>
          ))}
        </nav>
      </div>
      <div className="mx-auto w-full min-w-0 max-w-[1240px] flex-1 px-4 pb-20 pt-10 md:px-8 lg:px-12 lg:pb-24 lg:pt-14">{children}</div>
      <div className="lg:hidden"><SiteFooter /></div>
    </div>
  );
}
