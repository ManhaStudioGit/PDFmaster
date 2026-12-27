"use client";

import { useUsage } from "../components/UsageProvider";
import { Meter } from "./parts";

/** How many of the free files are left for the tools that have a limit. */
export default function FreeFiles() {
  const { used, limit, remaining } = useUsage();
  return (
    <>
      <p className="font-display text-[40px] font-semibold leading-none tracking-tight">{remaining} <span className="text-lg tracking-normal text-muted">of {limit} left</span></p>
      <Meter share={used / limit} className="mt-4 border border-line" />
      <p className="mt-3.5 text-[15px] text-muted">Edit, Sign, Redact, Protect and PDF to Word use these. The other tools have no limit.</p>
    </>
  );
}
