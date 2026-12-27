import { Eraser, Image as ImageIcon } from "lucide-react";
import { useRef, useState, type PointerEvent } from "react";
import Button from "../components/ui/Button";
import { Choices, Colors, Stepper, TextField } from "../components/ui/Controls";
import Notice from "../components/ui/Notice";
import { PICTURE_FAILED, readPicture } from "../lib/browser";
import { describeError } from "../lib/pdfErrors";
import { PAD, SIGNATURE_FONT, trimSignature, typedSignature, type SignaturePicture } from "./signature";

type Way = "draw" | "type" | "picture";

const INKS = [{ name: "Blue", value: "#1e2a78" }, { name: "Black", value: "#1b1b1b" }, { name: "Plum", value: "#3b0f33" }];
export const FIRST_INK = INKS[0].value;

type SignatureMakerProps = {
  color: string;
  onColor: (color: string) => void;
  /** The signature as it is now. Null while there is none. */
  value: SignaturePicture | null;
  onChange: (signature: SignaturePicture | null) => void;
};

/** Where a signature is drawn, typed or chosen from a picture. */
export default function SignatureMaker({ color, onColor, value, onChange }: SignatureMakerProps) {
  const [way, setWay] = useState<Way>("draw");
  const [thickness, setThickness] = useState(3);
  const [name, setName] = useState("");
  const [hasInk, setHasInk] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const pad = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const pictureInput = useRef<HTMLInputElement>(null);

  const penTo = (event: PointerEvent<HTMLCanvasElement>, start: boolean) => {
    const canvas = event.currentTarget;
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (PAD.width / rect.width);
    const y = (event.clientY - rect.top) * (PAD.height / rect.height);
    const context = canvas.getContext("2d")!;
    if (start) {
      context.beginPath();
      context.moveTo(x, y);
    }
    context.strokeStyle = color;
    context.lineWidth = thickness * 4;
    context.lineCap = "round";
    context.lineJoin = "round";
    // A line to the same place leaves a dot, as in the letter i.
    context.lineTo(x, y);
    context.stroke();
  };

  const endStroke = () => {
    if (!drawing.current) return;
    drawing.current = false;
    onChange(trimSignature(pad.current!));
  };

  const clearPad = () => {
    pad.current!.getContext("2d")!.clearRect(0, 0, PAD.width, PAD.height);
    setHasInk(false);
    onChange(null);
  };

  const type = (next: string, ink = color) => {
    setName(next);
    onChange(next.trim() ? typedSignature(next.trim(), ink) : null);
  };

  const chooseColor = (next: string) => {
    onColor(next);
    if (way === "type") type(name, next);
    if (way !== "draw" || !hasInk) return;
    // Colors what is already drawn, and leaves the empty parts empty.
    const context = pad.current!.getContext("2d")!;
    context.globalCompositeOperation = "source-in";
    context.fillStyle = next;
    context.fillRect(0, 0, PAD.width, PAD.height);
    context.globalCompositeOperation = "source-over";
    onChange(trimSignature(pad.current!));
  };

  const chooseWay = (next: Way) => {
    setWay(next);
    setHasInk(false);
    setErrors([]);
    onChange(next === "type" && name.trim() ? typedSignature(name.trim(), color) : null);
  };

  const choosePicture = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setErrors([]);
    try {
      onChange(await readPicture(file));
    } catch (error) {
      setErrors([describeError(error, PICTURE_FAILED)]);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <Choices
        label="How to make it" hideLabel columns={3} value={way} onChange={chooseWay}
        options={[{ value: "draw", label: "Draw" }, { value: "type", label: "Type" }, { value: "picture", label: "Picture" }]}
      />
      <Notice messages={errors} />
      {way === "draw" && (
        <div className="relative">
          <canvas
            ref={pad} width={PAD.width} height={PAD.height} role="img" aria-label="Drawing area. If you can't draw, choose Type."
            className="block w-full cursor-crosshair touch-none rounded-xl border border-control bg-white"
            style={{ aspectRatio: `${PAD.width} / ${PAD.height}` }}
            onPointerDown={(event) => {
              if (event.button !== 0) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              drawing.current = true;
              penTo(event, true);
              setHasInk(true);
            }}
            onPointerMove={(event) => drawing.current && penTo(event, false)} onPointerUp={endStroke} onPointerCancel={endStroke}
          />
          <span aria-hidden className="pointer-events-none absolute inset-x-5 bottom-[22%] border-b border-[#cbb3c2]" />
          {!hasInk && <p aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center text-[#6e5466]">Sign here</p>}
        </div>
      )}
      {way === "type" && (
        <>
          <TextField label="Your name" value={name} onChange={type} maxLength={60} />
          <p aria-hidden className="grid h-24 place-items-center overflow-hidden whitespace-nowrap rounded-xl border border-control bg-white px-4 text-4xl" style={{ fontFamily: SIGNATURE_FONT, color }}>
            {name || <span className="text-[#6e5466]">Your name</span>}
          </p>
        </>
      )}
      {way === "picture" && (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-control px-4 py-6 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element -- a local picture, not a web image */}
          {value && <img src={value.imageData} alt="Your signature" className="max-h-28 max-w-full rounded-lg bg-white object-contain p-2" />}
          <Button icon={ImageIcon} onClick={() => pictureInput.current?.click()}>{value ? "Choose another" : "Choose a picture"}</Button>
          <p className="text-sm text-muted">PNG or JPG. A PNG with a clear background looks best.</p>
          <input ref={pictureInput} type="file" accept="image/png,image/jpeg" aria-label="Signature picture" className="hidden" onChange={choosePicture} />
        </div>
      )}
      {way !== "picture" && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Colors label={way === "draw" ? "Pen color" : "Color"} hideLabel options={INKS} value={color} onChange={chooseColor} />
          {way === "draw" && <Button kind="quiet" icon={Eraser} disabled={!hasInk} onClick={clearPad} className="-mr-2 px-2.5">Clear</Button>}
        </div>
      )}
      {way === "draw" && (
        <div className="flex items-center justify-between gap-3">
          <span aria-hidden className="text-sm font-semibold">Pen thickness</span>
          <Stepper label="Pen thickness" value={thickness} min={1} max={8} onChange={setThickness} />
        </div>
      )}
    </div>
  );
}
