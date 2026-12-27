"use client";

import { SignUpButton, useAuth } from "@clerk/nextjs";
import { Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import Button, { buttonClass } from "../components/ui/Button";
import Chip from "../components/ui/Chip";
import { LogoSymbol } from "../components/ui/Logo";
import { ALL_TOOLS } from "../lib/tools";
import { PLANNED, PRO_PRICE, type PlanName } from "../lib/plans";

type Billing = keyof typeof PRO_PRICE;

const BILLING: { value: Billing; name: string }[] = [{ value: "monthly", name: "Monthly" }, { value: "yearly", name: "Yearly" }];
const action = "min-h-12 w-full";

function Plan({ name, price, per, allowance, features, className = "", children }: {
  name: PlanName;
  price: string;
  per: string;
  allowance: string;
  features: string[];
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <li className={`flex flex-col rounded-2xl bg-surface p-7 shadow-float lg:p-8 ${name === "Pro" ? "outline-2 -outline-offset-2 outline-brand" : "outline -outline-offset-1 outline-line"} ${className}`}>
      <div className="flex min-h-7 items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-heading text-[22px] font-bold tracking-tight">
          {name === "Pro" && <LogoSymbol className="w-[22px]" />}{name}
        </h2>
        {PLANNED.includes(name) && <Chip kind="warning">Coming soon</Chip>}
      </div>
      <p aria-live={name === "Pro" ? "polite" : undefined} className="mt-7 flex flex-wrap items-baseline gap-x-2">
        <strong className="font-display text-[42px] font-semibold leading-none tracking-[-0.04em]">{price}</strong>
        <span className="text-muted">{per}</span>
      </p>
      <p className="mt-5 font-semibold">{allowance}</p>
      <ul className="mb-9 mt-6 flex flex-1 flex-col gap-3.5">
        {features.map((feature) => (
          <li key={feature} className="flex gap-2.5 text-muted"><Check aria-hidden className="mt-0.5 size-[19px] flex-none text-accent" />{feature}</li>
        ))}
      </ul>
      {children}
    </li>
  );
}

/** The heading with the monthly and yearly switch, and the four plans. */
export default function Plans() {
  const { isSignedIn } = useAuth();
  const [billing, setBilling] = useState<Billing>("monthly");

  return (
    <>
      <div className="bg-brand text-on-brand">
        <div className="page-width flex flex-col items-start gap-8 pb-14 pt-12 md:flex-row md:items-end md:pt-20 xl:pb-[190px]">
          <div className="flex-1">
            <h1 className="page-title">Pay only when you need more</h1>
            <p className="mt-4 max-w-[56ch] text-balance text-lg">The core tools are free. Pro is for bigger jobs and AI.</p>
          </div>
          <fieldset className="flex flex-col gap-2 md:items-end">
            <legend className="sr-only">Show the Pro price</legend>
            <p className="text-[15px] font-semibold">Yearly saves $12 a year</p>
            <div className="flex rounded-xl bg-white p-1 text-[15px] font-semibold text-bar-ink">
              {BILLING.map(({ value, name }) => (
                <label key={value} className="relative flex min-h-11 cursor-pointer items-center rounded-[9px] px-5 has-checked:bg-bar-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-white">
                  <input type="radio" name="billing" className="absolute inset-0 cursor-pointer opacity-0" checked={billing === value} onChange={() => setBilling(value)} />
                  {name}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </div>

      <div className="page-width mt-10 xl:-mt-[126px]">
        {/* On phones Pro comes first, as in the comparison. */}
        <ul className="grid gap-5 md:grid-cols-2 lg:gap-6 xl:grid-cols-4">
          <Plan name="Guest" price="$0" per="No account" allowance="25 files in total" features={[`All ${ALL_TOOLS.length} tools`, "Most tools have no limit", "Files stay on your device"]} className="max-md:order-3">
            <Link href="/tools" className={buttonClass("secondary", action)}>Start now</Link>
          </Plan>
          <Plan name="Free" price="$0" per="With an account" allowance="50 files in total" features={[`All ${ALL_TOOLS.length} tools`, "Most tools have no limit", "Usage in your dashboard"]} className="max-md:order-2">
            {isSignedIn
              ? <Link href="/dashboard" className={buttonClass("secondary", action)}>Open your dashboard</Link>
              : <SignUpButton mode="modal"><Button className={action}>Create account</Button></SignUpButton>}
          </Plan>
          <Plan name="Pro" {...PRO_PRICE[billing]} allowance="1,000 files a month" features={["All tools, with bigger jobs", "500 AI credits a month", "Email support"]} className="max-md:order-1">
            <Button disabled className={action}>Not for sale yet</Button>
          </Plan>
          <Plan name="Business" price="Custom" per="for teams" allowance="Shared allowance" features={["Everything in Pro", "Members and roles", "One invoice for the team", "Priority support"]} className="max-md:order-4">
            <Link href="/contact" className={buttonClass("secondary", action)}>Talk to us</Link>
          </Plan>
        </ul>
        <p className="mt-8 text-muted">Pro and Business are not ready yet. Their prices and limits can still change.</p>
      </div>
    </>
  );
}
