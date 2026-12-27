import { BringToFront, Copy, Trash2 } from "lucide-react";
import Button, { IconButton } from "../ui/Button";
import { PanelTitle } from "../workspace/Workspace";
import type { Annotation, AnnotationType } from "../../lib/pdf/edit.ts";
import { Colors, NumberField, Slider, Stepper } from "../ui/Controls";
import type { SelectionAction, ToolStyle } from "./PageCanvas";

export const ITEM_NAMES: Record<AnnotationType, string> = {
  text: "Text", image: "Image", rectangle: "Rectangle", circle: "Circle", draw: "Drawing", cover: "Cover",
};

const toDegrees = (radians: number) => {
  const degrees = Math.round((radians * 180) / Math.PI) % 360;
  return degrees > 180 ? degrees - 360 : degrees <= -180 ? degrees + 360 : degrees;
};

/** Choices for the next item a tool makes. */
export function ToolSettings({ type, style, onChange }: {
  type: AnnotationType;
  style: ToolStyle;
  onChange: (updates: Partial<ToolStyle>) => void;
}) {
  if (type === "text") {
    return (
      <>
        <Slider label="Size" value={style.fontSize} min={8} max={72} onChange={(fontSize) => onChange({ fontSize })} />
        <Colors label="Color" value={style.textColor} onChange={(textColor) => onChange({ textColor })} />
      </>
    );
  }
  if (type === "image" || type === "cover") return null;
  return (
    <>
      <Slider label="Line thickness" value={style.strokeWidth} min={1} max={20} onChange={(strokeWidth) => onChange({ strokeWidth })} />
      <Colors label="Line color" value={style.drawColor} onChange={(drawColor) => onChange({ drawColor })} />
    </>
  );
}

type ItemProps = {
  item: Annotation;
  onChange: (updates: Partial<Annotation>) => void;
  onAction: (action: SelectionAction) => void;
  /** What to call the item. */
  name?: string;
  /** Leaves out "no color", for areas that must hide what is under them. */
  solid?: boolean;
  /** False when the same buttons are next to the item. */
  buttons?: boolean;
};

function PlaceField({ label, value, min = -2000, onChange }: { label: string; value: number; min?: number; onChange: (value: number) => void }) {
  return (
    <div>
      <p aria-hidden className="mb-1.5 text-sm font-semibold">{label}</p>
      <NumberField label={label} suffix="pt" min={min} max={5000} value={Math.round(value)} onChange={onChange} />
    </div>
  );
}

/** Everything that can be changed about the selected item. */
export function ItemSettings({ item, onChange, onAction, name = ITEM_NAMES[item.type], solid = false, buttons = true }: ItemProps) {
  const isShape = item.type === "rectangle" || item.type === "circle";
  const keepsShape = item.type === "image";
  return (
    <>
      <PanelTitle>{name}</PanelTitle>
      {item.type === "text" && (
        <>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Words</span>
            <textarea
              rows={2} value={item.text ?? ""} onChange={(event) => onChange({ text: event.target.value })}
              className="block w-full rounded-[10px] border border-control bg-surface px-3 py-2.5 text-base lg:text-[15px]"
            />
          </label>
          <Slider label="Size" value={item.fontSize} min={8} max={72} onChange={(fontSize) => onChange({ fontSize })} />
          <Colors label="Color" value={item.color} onChange={(color) => onChange({ color })} />
        </>
      )}
      {(isShape || item.type === "draw") && (
        <>
          <Slider label="Line thickness" value={item.strokeWidth} min={1} max={20} onChange={(strokeWidth) => onChange({ strokeWidth })} />
          <Colors label="Line color" value={item.color} onChange={(color) => onChange({ color })} />
        </>
      )}
      {(isShape || item.type === "cover") && (
        <Colors label={solid ? "Color" : "Fill color"} none={!solid} value={item.fillColor} onChange={(fillColor) => onChange({ fillColor })} />
      )}
      <Slider
        label="Angle" suffix="°" min={-180} max={180} value={toDegrees(item.rotation)}
        onChange={(degrees) => onChange({ rotation: (degrees * Math.PI) / 180 })}
      />
      <div className="grid grid-cols-2 gap-3">
        <PlaceField label="Left" value={item.x} onChange={(x) => onChange({ x })} />
        <PlaceField label="Top" value={item.y} onChange={(y) => onChange({ y })} />
        {item.type !== "text" && (
          <>
            <PlaceField label="Width" min={5} value={item.width} onChange={(width) => onChange({ width, ...(keepsShape && { height: (width * item.height) / item.width }) })} />
            <PlaceField label="Height" min={5} value={item.height} onChange={(height) => onChange({ height, ...(keepsShape && { width: (height * item.width) / item.height }) })} />
          </>
        )}
      </div>
      {buttons && (
        <div className="flex flex-wrap gap-2 lg:hidden">
          <Button icon={Copy} onClick={() => onAction("duplicate")}>Duplicate</Button>
          <Button icon={BringToFront} onClick={() => onAction("front")}>Bring to front</Button>
        </div>
      )}
    </>
  );
}

/** The few most used choices, in a strip above the tools on small screens. */
export function QuickSettings({ item, onChange, onAction, name = ITEM_NAMES[item.type], solid = false }: ItemProps) {
  const isText = item.type === "text";
  return (
    <>
      <div className="flex items-center gap-1">
        {isText
          ? (
            <input
              aria-label="Words" value={item.text ?? ""} onChange={(event) => onChange({ text: event.target.value })}
              className="h-11 min-w-0 flex-1 rounded-[10px] border border-control bg-surface px-3 text-base font-medium"
            />
          )
          : <p className="flex-1 font-semibold">{name}</p>}
        <IconButton label="Duplicate" icon={Copy} onClick={() => onAction("duplicate")} />
        <IconButton label={`Delete ${name.toLowerCase()}`} icon={Trash2} onClick={() => onAction("delete")} className="text-danger" />
      </div>
      {item.type !== "image" && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {item.type === "cover"
            ? <Colors label="Fill color" hideLabel none={!solid} value={item.fillColor} onChange={(fillColor) => onChange({ fillColor })} />
            : <Colors label="Color" hideLabel value={item.color} onChange={(color) => onChange({ color })} />}
          {isText && <Stepper label="Text size" value={item.fontSize} min={8} max={72} onChange={(fontSize) => onChange({ fontSize })} />}
          {!isText && item.type !== "cover" && (
            <Stepper label="Line thickness" value={item.strokeWidth} min={1} max={20} onChange={(strokeWidth) => onChange({ strokeWidth })} />
          )}
        </div>
      )}
    </>
  );
}
