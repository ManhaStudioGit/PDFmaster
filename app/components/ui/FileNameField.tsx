import { useId } from "react";

export default function FileNameField({ value, onChange, extension = ".pdf" }: {
  value: string;
  onChange: (value: string) => void;
  extension?: string;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">File name</label>
      <div className="flex h-[46px] items-center gap-2 rounded-[10px] border border-control bg-surface px-3.5 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ink">
        <input
          id={id} value={value} onChange={(event) => onChange(event.target.value)}
          autoComplete="off" spellCheck={false}
          className="min-w-0 flex-1 bg-transparent text-base outline-none!"
        />
        <span aria-hidden className="text-muted">{extension}</span>
      </div>
    </div>
  );
}
