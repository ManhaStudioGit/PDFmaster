"use client";

import { SignInButton, SignOutButton, SignUpButton, useUser } from "@clerk/nextjs";
import { LogOut } from "lucide-react";
import Link from "next/link";
import { useUsage } from "../components/UsageProvider";
import Button, { buttonClass } from "../components/ui/Button";

const card = "rounded-2xl border border-line bg-surface p-5 lg:p-7";
const heading = "font-heading text-[22px] font-bold tracking-tight";

function FreeFiles() {
  const { used, limit, remaining } = useUsage();
  return (
    <section className={card}>
      <h2 className={heading}>Free files</h2>
      <p className="mt-4 font-heading text-[40px] font-extrabold leading-none tracking-tight">{remaining} <span className="text-lg font-semibold tracking-normal text-muted">of {limit} left</span></p>
      <div aria-hidden className="mt-4 h-2.5 overflow-hidden rounded-full bg-canvas">
        <div className="h-full rounded-full bg-brand" style={{ width: `${(Math.min(used, limit) / limit) * 100}%` }} />
      </div>
      <p className="mt-4 text-muted">Edit, Sign, Redact, Protect and PDF to Word use these. The other tools have no limit. The count is kept in this browser.</p>
      <Link href="/" className={buttonClass("primary", "mt-6 max-sm:w-full")}>Open a tool</Link>
    </section>
  );
}

export default function Account() {
  const { user, isLoaded } = useUser();

  if (!isLoaded) return <p role="status" className="text-base text-muted">Loading your account…</p>;

  if (!user) {
    return (
      <section className={`${card} max-w-xl`}>
        <h2 className={heading}>You&apos;re signed out</h2>
        <p className="mt-2 text-base text-muted">Sign in to see your account. The tools work without one.</p>
        <div className="mt-6 flex flex-wrap gap-2.5">
          <SignInButton mode="modal"><Button kind="primary">Sign in</Button></SignInButton>
          <SignUpButton mode="modal"><Button>Create account</Button></SignUpButton>
        </div>
      </section>
    );
  }

  const profile = [
    { label: "Name", value: user.fullName || "Not set" },
    { label: "Email", value: user.primaryEmailAddress?.emailAddress ?? "Not set" },
    { label: "Member since", value: user.createdAt?.toLocaleDateString(undefined, { dateStyle: "long" }) ?? "Not known" },
  ];
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2 lg:gap-6">
      <section className={card}>
        <h2 className={heading}>Profile</h2>
        <dl className="mt-3 divide-y divide-line">
          {profile.map(({ label, value }) => (
            <div key={label} className="py-3.5">
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="mt-0.5 text-base font-medium [overflow-wrap:anywhere]">{value}</dd>
            </div>
          ))}
        </dl>
        <SignOutButton><Button icon={LogOut} className="mt-4 max-sm:w-full">Sign out</Button></SignOutButton>
      </section>
      <FreeFiles />
    </div>
  );
}
