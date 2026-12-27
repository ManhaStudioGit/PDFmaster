import { Eraser, Image as ImageIcon } from "lucide-react";
import { useRef, useState, type PointerEvent } from "react";
import Button from "../components/ui/Button";
import { Choices, Colors, Stepper, TextField } from "../components/ui/Controls";
import Dialog from "../components/ui/Dialog";
import Notice from "../components/ui/Notice";
import { PICTURE_FAILED, readPicture } from "../lib/browser";
import { describeError } from "../lib/pdfErrors";
import { PAD, SIGNATURE_FONT, trimSignature, typedSignature, type SignaturePicture } from "./signature";

type Way = "draw" | "type" | "picture";

type SignatureMakerProps = { open: boolean; onClose: () => void; onMake: (signature: SignaturePicture) => void };

/** The window where a signature is drawn, typed or chosen from a picture. */
export default function SignatureMaker(props: SignatureMakerProps) {
  return (
    <Dialog title="Make your signature" shape="sheet" open={props.open} onClose={props.onClose}>
      <Maker {...props} />
    </Dialog>
  );
}

function Maker({ onClose, onMake }: SignatureMakerProps) {
  const [way, setWay] = useState<Way>("draw");
  const [color, setColor] = useState("#000000");
  const [thickness, setThickness] = useState(3);
  const [name, setName] = useState("");
  const [hasInk, setHasInk] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const pad = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const pictureInput = useRef<HTMLInputElement>(null);

  const finish = (signature: SignaturePicture | null) => {
    if (!signature) return;
    onMake(signature);
    onClose();
  };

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
    context.lineWidth = thickness * 3;
    context.lineCap = "round";
    context.lineJoin = "round";
    // A line to the same place leaves a dot, as in the letter i.
    context.lineTo(x, y);
    context.stroke();
  };

  const clearPad = () => {
    pad.current!.getContext("2d")!.clearRect(0, 0, PAD.width, PAD.height);
    setHasInk(false);
  };

  const choosePicture = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setErrors([]);
    try {
      finish(await readPicture(file));
    } catch (error) {
      setErrors([describeError(error, PICTURE_FAILED)]);
    }
  };

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (way === "draw") finish(trimSignature(pad.current!));
        if (way === "type" && name.trim()) finish(typedSignature(name.trim(), color));
      }}
    >
      <Choices
        label="How to make it" hideLabel columns={3} value={way} onChange={(next) => { setWay(next); setHasInk(false); setErrors([]); }}
        options={[{ value: "draw", label: "Draw" }, { value: "type", label: "Type" }, { value: "picture", label: "Picture" }]}
      />
      <Notice messages={errors} />
      {way === "draw" && (
        <div className="relative">
          <canvas
            ref={pad} width={PAD.width} height={PAD.height} role="img" aria-label="Drawing area. If you can't draw, choose Type."
            className="block aspect-[8/3] w-full cursor-crosshair touch-none rounded-xl border-2 border-dashed border-control bg-white"
            onPointerDown={(event) => {
              if (event.button !== 0) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              drawing.current = true;
              penTo(event, true);
              setHasInk(true);
            }}
            onPointerMove={(event) => drawing.current && penTo(event, false)}
            onPointerUp={() => { drawing.current = false; }} onPointerCancel={() => { drawing.current = false; }}
          />
          {!hasInk && <p aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center text-lg text-[#4d6064]">Sign here</p>}
        </div>
      )}
      {way === "type" && (
        <>
          <TextField label="Your name" value={name} onChange={setName} maxLength={60} />
          <p aria-hidden className="grid aspect-[8/2] place-items-center overflow-hidden whitespace-nowrap rounded-xl border border-line bg-white px-4 text-5xl" style={{ fontFamily: SIGNATURE_FONT, color }}>
            {name || <span className="text-[#4d6064]">Your name</span>}
          </p>
        </>
      )}
      {way === "picture" && (
        <div className="flex flex-col items-center gap-3 rounded-xl border-2 border-dashed border-control px-5 py-10 text-center">
          <Button kind="primary" icon={ImageIcon} onClick={() => pictureInput.current?.click()}>Choose a picture</Button>
          <p className="text-sm text-muted">PNG or JPG. A PNG with a clear background looks best.</p>
          <input ref={pictureInput} type="file" accept="image/png,image/jpeg" aria-label="Signature picture" className="hidden" onChange={choosePicture} />
        </div>
      )}
      {way !== "picture" && (
        <>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <Colors label={way === "draw" ? "Pen color" : "Color"} value={color} onChange={setColor} />
            {way === "draw" && <Stepper label="Pen thickness" value={thickness} min={1} max={8} onChange={setThickness} />}
          </div>
          <div className="flex gap-3">
            {way === "draw" && <Button icon={Eraser} disabled={!hasInk} onClick={clearPad} className="min-h-12">Clear</Button>}
            <Button type="submit" kind="primary" disabled={way === "draw" ? !hasInk : !name.trim()} className="min-h-12 flex-1">Use this signature</Button>
          </div>
        </>
      )}
      <p className="text-sm text-muted">Your signature stays on this device and is gone when you close the tab.</p>
    </form>
  );
}
