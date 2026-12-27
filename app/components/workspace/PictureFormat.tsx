import { Choices, Colors, Slider } from "../ui/Controls";
import { PICTURE_TYPES, sameType, type PictureType } from "../../lib/images/picture.ts";

const WHITE_FIRST = [{ name: "White", value: "#ffffff" }, { name: "Black", value: "#000000" }, { name: "Gray", value: "#e5e7eb" }, { name: "Teal", value: "#0f5f62" }];

export type Format = { type: PictureType; quality: number; background: string };

/** Which kind of file the new pictures are, with what that kind needs to know. */
export function PictureFormat({ value, onChange, types = ["image/jpeg", "image/png", "image/webp"], seeThrough = true }: {
  value: Format;
  onChange: (value: Format) => void;
  types?: PictureType[];
  /** The pictures can have see-through places. */
  seeThrough?: boolean;
}) {
  const set = (change: Partial<Format>) => onChange({ ...value, ...change });
  return (
    <div className="flex flex-col gap-5">
      {types.length > 1 && (
        <Choices
          label="Save as" columns={types.length === 2 ? 2 : 3} value={value.type} onChange={(type) => set({ type })}
          options={types.map((type) => ({ value: type, label: PICTURE_TYPES[type].name }))}
        />
      )}
      {value.type !== "image/png" && <Slider label="Quality" suffix="%" min={10} max={100} value={value.quality} onChange={(quality) => set({ quality })} />}
      {value.type === "image/jpeg" && seeThrough && <Colors label="Color behind see-through places" options={WHITE_FIRST} value={value.background} onChange={(background) => set({ background })} />}
    </div>
  );
}

export const startFormat = (type: PictureType): Format => ({ type, quality: 88, background: "#ffffff" });
export const formatFor = (file: File) => startFormat(sameType(file));
export const encodeOptions = ({ type, quality, background }: Format) => ({ type, quality: quality / 100, background });
