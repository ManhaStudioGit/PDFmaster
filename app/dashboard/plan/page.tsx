"use client";

import { SignUpButton, useUser } from "@clerk/nextjs";
import { Check } from "lucide-react";
import Link from "next/link";
import Button, { buttonClass } from "../../components/ui/Button";
import Chip from "../../components/ui/Chip";
import { ALL_TOOLS } from "../../lib/tools";
import FreeFiles from "../FreeFiles";
import { Card, PageHead } from "../parts";

export default function Plan() {
  const { user } = useUser();
  const features = [
    `All ${ALL_TOOLS.length} tools`, `${user ? 50 : 25} files in total with the five tools that have a limit`, "No limit with all other tools", "Files stay on your device",
  ];
  return (
    <>
      <PageHead title="Plan and billing" intro="ManhaTools costs nothing today." />
      <div className="grid gap-5 lg:gap-7 xl:grid-cols-2">
        <Card title={user ? "Free plan" : "Guest"} tint>
          <p className="flex items-center gap-3"><span className="font-display text-[40px] font-semibold leading-none tracking-tight">$0</span><Chip kind="success" icon={Check}>Active</Chip></p>
          <ul className="mt-5 flex flex-col gap-2">
            {features.map((feature) => <li key={feature} className="flex gap-2.5"><Check aria-hidden className="mt-0.5 size-[19px] flex-none text-accent" />{feature}</li>)}
          </ul>
          {!user && <SignUpButton mode="modal"><Button kind="primary" className="mt-6 max-sm:w-full">Create a free account</Button></SignUpButton>}
        </Card>
        <Card title="Free files"><FreeFiles /></Card>
        <Card title="Pro">
          <Chip kind="warning">Coming soon</Chip>
          <p className="mt-3 max-w-[52ch] text-muted">For bigger jobs and more files. It is not for sale yet, and nothing changes for you until you choose it.</p>
          <Link href="/pricing" className={buttonClass("secondary", "mt-5 max-sm:w-full")}>Compare plans</Link>
        </Card>
        <Card title="Payments and invoices">
          <p className="max-w-[52ch] text-muted">None. We have no payment details from you. When paid plans start, your invoices will be here.</p>
        </Card>
      </div>
    </>
  );
}
