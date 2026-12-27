"use client";

import { Image as ImageIcon, Info } from "lucide-react";
import { useId, useRef, useState } from "react";
import Button from "../components/ui/Button";
import { Choices, Colors, Slider, Switch, TextField } from "../components/ui/Controls";
import ImageTool from "../components/workspace/ImageTool";
import { PanelTitle, Tip } from "../components/workspace/Workspace";
import { drawImage, encodePicture, openImage, sameType } from "../lib/images/picture.ts";
import { drawMark } from "../lib/images/watermark.ts";
import { findTool } from "../lib/tools";
import type { Picture } from "../lib/useImages";

const STEPS = [
  { title: "Choose pictures", text: "Pick them, or drop them on the page." },
  { title: "Add your mark", text: "Type some words, or use a picture such as your logo." },
  { title: "Save", text: "Every picture gets the same mark. Your originals do not change." },
];
const QUESTIONS = [
  { title: "Are my pictures uploaded?", text: "No. The tool runs in your browser, so the pictures stay on your device." },
  { title: "Which logo works best?", text: "A PNG or SVG with a see-through background." },
  { title: "Does it stop copying?", text: "No, but it shows whose picture it is. A mark that repeats is harder to cut away." },
];
const COLORS = [{ name: "White", value: "#ffffff" }, { name: "Black", value: "#000000" }, { name: "Teal", value: "#0f5f62" }, { name: "Red", value: "#b3261e" }];
const ROWS = ["Top", "Middle", "Bottom"];
const COLUMNS = ["left", "center", "right"];

type Logo = { file: File; image: HTMLImageElement; url: string };

/** Pick one of nine places. */
function Spots({ value, onChange }: { value: { column: number; row: number }; onChange: (value: { column: number; row: number }) => void }) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-2.5 text-sm font-semibold">Place</legend>
      <div className="grid w-36 grid-cols-3 gap-1 rounded-xl bg-canvas p-1">
        {ROWS.flatMap((rowName, row) => COLUMNS.map((columnName, column) => (
          <label key={`${row}${column}`} title={`${rowName} ${columnName}`} className="relative grid h-11 cursor-pointer place-items-center rounded-lg hover:bg-tint has-checked:bg-tip! has-focus-visible:outline-3 has-focus-visible:outline-ink">
            <input
              type="radio" name={name} aria-label={`${rowName} ${columnName}`} checked={value.row === row && value.column === column}
              onChange={() => onChange({ row, column })} className="peer absolute inset-0 cursor-pointer opacity-0"
            />
            <span aria-hidden className="size-2.5 rounded-full bg-control peer-checked:bg-on-tip" />
          </label>
        )))}
      </div>
    </fieldset>
  );
}

export default function WatermarkImagesPage() {
  const [kind, setKind] = useState<"words" | "picture">("words");
  const [text, setText] = useState("Your name");
  const [color, setColor] = useState("#ffffff");
  const [logo, setLogo] = useState<Logo | null>(null);
  const [logoFailed, setLogoFailed] = useState(false);
  const [size, setSize] = useState(30);
  const [strength, setStrength] = useState(60);
  const [angle, setAngle] = useState(0);
  const [repeat, setRepeat] = useState(false);
  const [spot, setSpot] = useState({ column: 2, row: 2 });
  const chooser = useRef<HTMLInputElement>(null);

  const chooseLogo = async (file?: File) => {
    if (!file) return;
    try {
      const image = await openImage(file);
      setLogo({ file, image, url: image.src });
      setLogoFailed(false);
    } catch (error) {
      console.error(error);
      setLogoFailed(true);
    }
  };
  const content = kind === "words" ? (text.trim() ? { text: text.trim(), color, bold: true } : null) : logo && { picture: logo.image };
  const mark = async ({ file, width, height }: Picture) => {
    if (!content) return file;
    const canvas = drawImage(await openImage(file), { size: { width, height } });
    drawMark(canvas, { content, size: size / 100, opacity: strength / 100, angle, spot: repeat ? null : spot });
    return encodePicture(canvas, sameType(file), 0.92);
  };

  return (
    <ImageTool
      tool={findTool("/watermark-images")} intro="Put your name or logo on your pictures." kinds="JPG, PNG, WebP, GIF, BMP, AVIF or SVG" steps={STEPS} questions={QUESTIONS}
      next={["/resize-images", "/compress-images", "/watermark", "/remove-metadata"]} suffix="-marked"
      keyOf={() => JSON.stringify([kind, kind === "words" ? [text, color] : logo?.url, size, strength, angle, repeat || spot])} convert={mark}
      settings={() => (
        <>
          <div className="flex flex-col gap-5">
            <PanelTitle>Your mark</PanelTitle>
            <Choices label="Kind of mark" hideLabel columns={2} value={kind} onChange={setKind} options={[{ value: "words", label: "Words" }, { value: "picture", label: "Picture" }]} />
            {kind === "words"
              ? <><TextField label="Words" value={text} onChange={setText} /><Colors label="Color" options={COLORS} value={color} onChange={setColor} /></>
              : (
                <div>
                  <input
                    ref={chooser} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" aria-label="Choose a logo" className="sr-only" tabIndex={-1}
                    onChange={(event) => { void chooseLogo(event.target.files?.[0]); event.target.value = ""; }}
                  />
                  <Button icon={ImageIcon} onClick={() => chooser.current?.click()} className="w-full">{logo ? "Choose another logo" : "Choose a logo"}</Button>
                  <p role="status" className={`mt-2 text-sm [overflow-wrap:anywhere] ${logoFailed ? "text-danger" : "text-muted"}`}>{logoFailed ? "This picture couldn't be opened. Try a PNG." : logo ? logo.file.name : "PNG, SVG, JPG or WebP."}</p>
                </div>
              )}
          </div>
          <div className="flex flex-col gap-5">
            <PanelTitle>How it looks</PanelTitle>
            <Slider label="Size" suffix="%" min={5} max={100} value={size} onChange={setSize} />
            <Slider label="Strength" suffix="%" min={10} max={100} value={strength} onChange={setStrength} />
            <Slider label="Angle" suffix="°" min={-90} max={90} value={angle} onChange={setAngle} />
            <Switch label="Repeat over the whole picture" checked={repeat} onChange={setRepeat} />
            {!repeat && <Spots value={spot} onChange={setSpot} />}
          </div>
          <Tip icon={Info}>The size follows each picture, so the mark looks the same on small and large ones.</Tip>
        </>
      )}
    />
  );
}
