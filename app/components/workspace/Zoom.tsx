import { Maximize, Minus, Plus } from "lucide-react";
import { IconButton } from "../ui/Button";

const LEVELS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3];
/** Screen pixels for each PDF point at 100%. */
export const FULL_SIZE = 96 / 72;

type ZoomProps = {
  /** Null fits the page to the window. */
  value: number | null;
  /** The zoom that "fit" comes down to at the moment. */
  fit: number;
  onChange: (value: number | null) => void;
  /** Only the plus and minus buttons. */
  small?: boolean;
};

export default function Zoom({ value, fit, onChange, small = false }: ZoomProps) {
  const now = value ?? fit;
  const smaller = LEVELS.findLast((level) => level < now - 0.01);
  const larger = LEVELS.find((level) => level > now + 0.01);
  return (
    <div role="group" aria-label="Zoom" className="flex items-center rounded-xl border border-line bg-surface">
      <IconButton label="Zoom out" icon={Minus} disabled={!smaller} onClick={() => smaller && onChange(smaller)} />
      <span role="status" className={small ? "sr-only" : "w-14 text-center text-sm font-semibold"}>
        <span className="sr-only">Zoom </span>{value === null ? "Fit" : `${Math.round(value * 100)}%`}
      </span>
      <IconButton label="Zoom in" icon={Plus} disabled={!larger} onClick={() => larger && onChange(larger)} />
      {!small && (
        <>
          <span aria-hidden className="h-6 w-px bg-line" />
          <IconButton label="Fit page to window" icon={Maximize} onClick={() => onChange(null)} />
        </>
      )}
    </div>
  );
}
