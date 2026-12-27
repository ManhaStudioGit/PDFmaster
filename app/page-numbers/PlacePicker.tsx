import { useId } from "react";

export type Place = "top-left" | "top" | "top-right" | "bottom-left" | "bottom" | "bottom-right" | "custom";
const PLACES: { value: Place; label: string }[] = [
  { value: "top-left", label: "Top left" }, { value: "top", label: "Top" }, { value: "top-right", label: "Top right" },
  { value: "bottom-left", label: "Bottom left" }, { value: "bottom", label: "Bottom" }, { value: "bottom-right", label: "Bottom right" },
];

const spot = "relative grid cursor-pointer place-items-center font-semibold hover:bg-tint has-checked:bg-tip! has-checked:text-on-tip has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink";

/** A small page with the six usual places for a number. `small` shows them as words in two rows instead. */
export default function PlacePicker({ value, onChange, small = false }: { value: Place; onChange: (place: Place) => void; small?: boolean }) {
  const name = useId();
  const option = (place: (typeof PLACES)[number], className: string) => (
    <label key={place.value} title={place.label} className={`${spot} ${className}`}>
      <input
        type="radio" name={name} checked={value === place.value} onChange={() => onChange(place.value)}
        className="absolute inset-0 cursor-pointer opacity-0"
      />
      <span className={small ? "" : "sr-only"}>{place.label}</span>
      {!small && <span aria-hidden>1</span>}
    </label>
  );
  if (small) {
    return (
      <fieldset>
        <legend className="sr-only">Place</legend>
        <div className="grid grid-cols-3 rounded-xl bg-canvas p-1">{PLACES.map((place) => option(place, "min-h-11 rounded-lg text-[15px]"))}</div>
      </fieldset>
    );
  }
  const row = (places: typeof PLACES) => <div className="flex justify-between">{places.map((place) => option(place, "size-11 rounded-[10px]"))}</div>;
  return (
    <fieldset>
      <legend className="sr-only">Place</legend>
      <div className="mx-auto flex h-60 w-44 flex-col justify-between rounded border border-control bg-surface p-1.5 shadow-card">
        {row(PLACES.slice(0, 3))}
        <div aria-hidden className="flex flex-col gap-2 px-3">
          {["w-2/3", "w-full", "w-full", "w-4/5"].map((width, index) => <span key={index} className={`h-1.5 rounded-full bg-line ${width}`} />)}
        </div>
        {row(PLACES.slice(3))}
      </div>
      <p role="status" className="mt-2.5 text-center text-sm text-muted">{PLACES.find((place) => place.value === value)?.label ?? "Where you dragged it"}</p>
    </fieldset>
  );
}
