import { useId, useState } from "react";
import { pageRanges, parsePageRanges } from "../../lib/pageOrder";

/** Page numbers typed the short way, such as "1-3, 6". They count once the person presses Enter or leaves the field. */
export default function PageNumbersField({ label, value, last, onChange }: {
  label: string;
  value: number[];
  /** The number of the last page. */
  last: number;
  onChange: (numbers: number[]) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [wrong, setWrong] = useState(false);

  const finish = () => {
    if (draft === null) return;
    const numbers = parsePageRanges(draft, last);
    setWrong(numbers === null);
    if (numbers === null) return;
    setDraft(null);
    onChange(numbers);
  };

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{label}</label>
      <input
        id={id} type="text" autoComplete="off" placeholder="For example 1-3, 6" aria-invalid={wrong} aria-describedby={`${id}-help`}
        value={draft ?? pageRanges([...value].sort((a, b) => a - b))}
        onChange={(event) => setDraft(event.target.value)} onBlur={finish} onKeyDown={(event) => event.key === "Enter" && finish()}
        className="h-[46px] w-full rounded-[10px] border border-control bg-surface px-3.5 text-base placeholder:text-muted aria-invalid:border-danger"
      />
      <p id={`${id}-help`} role="status" className="mt-1.5 text-sm text-danger empty:hidden">
        {wrong && `Use numbers from 1 to ${last}, such as 1-3, 6.`}
      </p>
    </div>
  );
}
