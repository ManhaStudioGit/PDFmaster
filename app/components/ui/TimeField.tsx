import { useId } from "react";
import { clock, readClock } from "../../lib/media/formats.ts";

/** A moment in a video or recording, typed as minutes and seconds. */
export default function TimeField({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  const id = useId();
  const shown = clock(value, true);
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{label}</label>
      <input
        // A new key shows the new value when it changes from outside, without fighting the typing.
        key={shown} id={id} defaultValue={shown} autoComplete="off" inputMode="text"
        onBlur={(event) => {
          const typed = readClock(event.target.value);
          if (typed === null || event.target.value === shown) event.target.value = shown;
          else {
            const next = Math.min(max, Math.max(min, typed));
            event.target.value = clock(next, true);
            onChange(next);
          }
        }}
        onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
        className="h-11 w-full rounded-[10px] border border-control bg-surface px-3 text-base font-medium tabular-nums lg:text-[15px]"
      />
    </div>
  );
}
