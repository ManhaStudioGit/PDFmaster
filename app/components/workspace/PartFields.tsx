import TimeField from "../ui/TimeField";
import { SHORTEST, type Part } from "./Timeline";
import { Fact, PanelTitle } from "./Workspace";
import { clock } from "../../lib/media/formats.ts";

/** The start and end of a part, as times to type. */
export default function PartFields({ part, duration, onChange }: { part: Part; duration: number; onChange: (part: Part) => void }) {
  return (
    <div>
      <PanelTitle>Use this part</PanelTitle>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <TimeField label="Start" value={part.start} min={0} max={part.end - SHORTEST} onChange={(start) => onChange({ ...part, start })} />
        <TimeField label="End" value={part.end} min={part.start + SHORTEST} max={duration} onChange={(end) => onChange({ ...part, end })} />
      </div>
      <dl className="mt-2"><Fact label="Length">{clock(part.end - part.start, true)}</Fact></dl>
    </div>
  );
}
