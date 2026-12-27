import { Search } from "lucide-react";

export default function SearchField({ value, onChange, inputRef, className = "" }: {
  value: string;
  onChange: (value: string) => void;
  inputRef?: React.Ref<HTMLInputElement>;
  className?: string;
}) {
  return (
    <label className={`flex h-[54px] flex-none items-center gap-2.5 rounded-xl border border-control bg-surface px-4 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ink ${className}`}>
      <Search aria-hidden className="size-5 text-muted" />
      <input
        ref={inputRef} type="search" aria-label="Find a tool" placeholder="What do you want to do?"
        value={value} onChange={(event) => onChange(event.target.value)}
        className="min-w-0 flex-1 bg-transparent text-base outline-none! placeholder:text-muted"
      />
    </label>
  );
}
