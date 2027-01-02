import { Check, ChevronDown, Minus, Plus } from "lucide-react";
import { useId } from "react";
import { IconButton } from "./Button";

const COLORS = [
  { name: "Black", value: "#000000" },
  { name: "Blue", value: "#17457a" },
  { name: "Orange", value: "#c2410c" },
  { name: "Green", value: "#17693b" },
  { name: "Red", value: "#b3261e" },
];

type ColorsProps = {
  label: string;
  /** Empty when no color is chosen yet. */
  value: string;
  onChange: (value: string) => void;
  /** Other colors than the usual ones. */
  options?: { name: string; value: string }[];
  /** Adds a choice for no color at all. */
  none?: boolean;
  hideLabel?: boolean;
};

export function Colors({ label, value, onChange, options = COLORS, none = false, hideLabel = false }: ColorsProps) {
  const name = useId();
  const choices = none ? [{ name: "None", value: "transparent" }, { name: "White", value: "#ffffff" }, ...COLORS.slice(1, 4)] : options;
  const custom = value.startsWith("#") && !choices.some((color) => color.value === value.toLowerCase());
  const swatch = "relative grid size-8 cursor-pointer place-items-center rounded-full border-3 border-surface outline-2 outline-control lg:size-9 has-checked:outline-brand has-checked:outline-3 has-focus-visible:outline-offset-2";
  return (
    <fieldset>
      <legend className={hideLabel ? "sr-only" : "mb-2.5 text-sm font-semibold"}>{label}</legend>
      <div className="flex gap-2">
        {choices.map((color) => (
          <label key={color.value} title={color.name} className={swatch} style={{ background: color.value }}>
            <input
              type="radio" name={name} aria-label={color.name} className="peer absolute inset-0 cursor-pointer opacity-0"
              checked={value.toLowerCase() === color.value} onChange={() => onChange(color.value)}
            />
            {color.value === "transparent" && <span aria-hidden className="absolute h-px w-7 rotate-[-45deg] bg-danger" />}
            <Check aria-hidden className={`hidden size-[18px] peer-checked:block ${["transparent", "#ffffff"].includes(color.value) ? "text-ink" : "text-white"}`} />
          </label>
        ))}
        <label
          title="Another color"
          className={`relative grid size-8 cursor-pointer place-items-center rounded-full border-3 border-surface outline-2 lg:size-9 has-focus-visible:outline-offset-2 ${custom ? "outline-3 outline-brand" : "outline-control"}`}
          style={{ background: custom ? value : "conic-gradient(#e5484d, #f5d90a, #30a46c, #0091ff, #8e4ec6, #e5484d)" }}
        >
          <input
            type="color" aria-label={`${label}: another color`} className="absolute inset-0 size-full cursor-pointer opacity-0"
            value={value.startsWith("#") ? value : "#ffffff"} onChange={(event) => onChange(event.target.value)}
          />
        </label>
      </div>
    </fieldset>
  );
}

export type NumberProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  suffix?: string;
};

const keepInside = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function NumberField({ label, value, min, max, onChange, suffix = "", small = false }: NumberProps & { small?: boolean }) {
  return (
    <span className={`flex items-center rounded-lg border border-control bg-surface px-2.5 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ink ${small ? "h-9 w-[74px]" : "h-11"}`}>
      <input
        // A new key shows the new value when it changes from outside, without fighting the typing.
        key={value} type="number" inputMode="decimal" aria-label={label} min={min} max={max} defaultValue={value}
        onBlur={(event) => {
          const typed = event.target.valueAsNumber;
          if (Number.isNaN(typed)) event.target.value = `${value}`;
          else if (typed !== value) onChange(keepInside(typed, min, max));
        }}
        onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
        className="min-w-0 flex-1 appearance-none bg-transparent text-base font-medium outline-none! [-moz-appearance:textfield] lg:text-sm [&::-webkit-inner-spin-button]:appearance-none"
      />
      {suffix && <span aria-hidden className="text-sm text-muted">{suffix}</span>}
    </span>
  );
}

export function Slider(props: NumberProps) {
  const { label, value, min, max, onChange } = props;
  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">{label}</span>
        <NumberField {...props} label={`${label}, exact`} small />
      </div>
      <input
        type="range" aria-label={label} min={min} max={max} value={value} onChange={(event) => onChange(event.target.valueAsNumber)}
        className="mt-1.5 h-7 w-full cursor-pointer accent-accent"
      />
    </div>
  );
}

export function Stepper({ label, value, min, max, onChange }: NumberProps) {
  return (
    <div role="group" aria-label={label} className="flex items-center rounded-[10px] border border-control">
      <IconButton label={`${label}: smaller`} icon={Minus} disabled={value <= min} onClick={() => onChange(value - 1)} />
      <span role="status" className="min-w-6 text-center font-semibold">{value}</span>
      <IconButton label={`${label}: larger`} icon={Plus} disabled={value >= max} onClick={() => onChange(value + 1)} />
    </div>
  );
}

type ChoicesProps<T extends string> = {
  label: string;
  value: T;
  options: { value: T; label: string; hint?: string; /** At the end of a card, such as a size. */ note?: React.ReactNode }[];
  onChange: (value: T) => void;
  /** Words side by side on one strip, instead of cards below each other. */
  columns?: 2 | 3;
  hideLabel?: boolean;
};

/** Pick one of a few. */
export function Choices<T extends string>({ label, value, options, onChange, columns, hideLabel = false }: ChoicesProps<T>) {
  const name = useId();
  const layout = columns ? `rounded-xl bg-canvas p-1 ${columns === 3 ? "grid-cols-3" : "grid-cols-2"}` : "gap-2.5";
  const card = columns
    ? "min-h-11 items-center justify-center rounded-lg px-1.5 py-1 text-center text-[15px] hover:bg-tint has-checked:bg-tip! has-checked:text-on-tip"
    : "min-h-[62px] items-center gap-3.5 rounded-xl border border-control px-3.5 py-2.5 hover:bg-tint has-checked:border-brand has-checked:bg-tint has-checked:ring-1 has-checked:ring-brand";
  return (
    <fieldset className="min-w-0">
      <legend className={hideLabel ? "sr-only" : "mb-2.5 text-sm font-semibold"}>{label}</legend>
      <div className={`grid ${layout}`}>
        {options.map((option) => (
          <label
            key={option.value}
            className={`group relative flex cursor-pointer font-semibold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink ${card}`}
          >
            <input
              type="radio" name={name} checked={value === option.value} onChange={() => onChange(option.value)}
              className={columns ? "absolute inset-0 cursor-pointer opacity-0" : "size-5 flex-none accent-accent"}
            />
            <span className={columns ? "" : "min-w-0 flex-1 leading-snug"}>
              {option.label}{" "}
              {option.hint && <span className={`block text-sm font-normal text-muted ${columns ? "group-has-checked:text-on-tip" : ""}`}>{option.hint}</span>}
            </span>
            {option.note && <span className="flex-none text-[15px]">{option.note}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Pick one of many, in less room than `Choices`. */
export function SelectField<T extends string>({ label, value, options, onChange }: Pick<ChoicesProps<T>, "label" | "value" | "onChange"> & { options: { value: T; label: string }[] }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{label}</label>
      <div className="relative">
        <select
          id={id} value={value} onChange={(event) => onChange(event.target.value as T)}
          className="h-11 w-full cursor-pointer appearance-none truncate rounded-[10px] border border-control bg-surface pl-3 pr-10 text-base font-medium lg:text-[15px]"
        >
          {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-3 size-5 text-muted" />
      </div>
    </div>
  );
}

/** Turns one thing on or off. */
export function Switch({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex min-h-12 flex-none cursor-pointer items-center gap-3.5">
      <span className="flex-1">
        <span className="block font-semibold">{label}</span>
        {hint && <span className="block text-sm text-muted">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={(event) => onChange(event.target.checked)} className="peer sr-only" />
      <span
        aria-hidden
        className="flex h-7 w-[52px] flex-none items-center rounded-full border border-control bg-surface px-1 outline-ink before:size-[18px] before:rounded-full before:bg-control before:transition-transform peer-checked:border-accent peer-checked:bg-brand peer-checked:before:translate-x-6 peer-checked:before:bg-on-brand peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2"
      />
    </label>
  );
}

type TextFieldProps = Omit<React.ComponentProps<"input">, "onChange"> & { label: string; hideLabel?: boolean; onChange: (value: string) => void };

export function TextField({ label, hideLabel = false, onChange, ...props }: TextFieldProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={hideLabel ? "sr-only" : "mb-1.5 block text-sm font-semibold"}>{label}</label>
      <input
        id={id} type="text" autoComplete="off" {...props} onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-[10px] border border-control bg-surface px-3 text-base font-medium lg:text-[15px]"
      />
    </div>
  );
}
