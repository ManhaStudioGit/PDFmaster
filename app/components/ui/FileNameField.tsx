import { useId } from "react";

export default function FileNameField({ value, onChange, extension = ".pdf" }: {
  value: string;
  onChange: (value: string) => void;
  extension?: string;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">File name</label>
      <div className="flex h-11 items-center rounded-[10px] border border-control bg-surface px-3 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-brand">
        <input
          id={id} value={value} onChange={(event) => onChange(event.target.value)}
          autoComplete="off" spellCheck={false}
          className="min-w-0 flex-1 bg-transparent text-base font-medium outline-none! lg:text-[15px]"
        />
        <span aria-hidden className="text-sm text-muted">{extension}</span>
      </div>
    </div>
  );
}
