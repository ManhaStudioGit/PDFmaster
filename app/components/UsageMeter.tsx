"use client";

import { useUsage } from "./UsageProvider";

export default function UsageMeter() {
  const { remaining, limit, isSignedIn } = useUsage();
  const low = remaining <= 5;

  return (
    <div className="hidden md:flex flex-col items-end gap-1 mr-2">
      <span className={`text-[11px] font-medium ${low ? "text-amber-600" : "text-slate-500"}`}>
        {remaining} of {limit} files left{!isSignedIn && " · free"}
      </span>
      <div className="w-20 h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${low ? "bg-amber-500" : "bg-indigo-500"}`}
          style={{ width: `${(remaining / limit) * 100}%` }}
        />
      </div>
    </div>
  );
}