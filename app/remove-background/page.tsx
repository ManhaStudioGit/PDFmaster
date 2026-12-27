"use client";

import { Info } from "lucide-react";
import { useState } from "react";
import { Choices, Colors, Slider, Switch } from "../components/ui/Controls";
import ImageTool from "../components/workspace/ImageTool";
import { PanelTitle, Tip, Warning } from "../components/workspace/Workspace";
import { clearBackground, edgeColor } from "../lib/images/background.ts";
import { drawImage, encodePicture, openImage } from "../lib/images/picture.ts";
import { findTool } from "../lib/tools";
import type { Picture } from "../lib/useImages";

const STEPS = [
  { title: "Choose pictures", text: "Best are logos, products and drawings on one plain color." },
  { title: "Set how much goes", text: "You see the result right away." },
  { title: "Save", text: "You get a PNG with a see-through background, or a new color behind." },
];
const QUESTIONS = [
  { title: "Are my pictures uploaded?", text: "No. The tool runs in your browser, so the pictures stay on your device." },
  { title: "Which pictures work?", text: "Those with a plain background, such as white paper or a studio wall. It finds that color at the edges and clears it." },
  { title: "What about people in a street?", text: "That doesn't work here. Busy backgrounds need AI, which this tool doesn't use." },
];
const BEHIND = [{ name: "White", value: "#ffffff" }, { name: "Black", value: "#000000" }, { name: "Gray", value: "#e5e7eb" }, { name: "Teal", value: "#0f5f62" }, { name: "Yellow", value: "#facc15" }];

const numbers = (color: string) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16)) as [number, number, number];

export default function RemoveBackgroundPage() {
  const [reach, setReach] = useState(12);
  const [inside, setInside] = useState(false);
  const [behind, setBehind] = useState<"nothing" | "color">("nothing");
  const [color, setColor] = useState("#ffffff");
  const [background, setBackground] = useState<Record<string, string>>({});
  /** What share of each picture went, to say so when nothing or everything did. */
  const [gone, setGone] = useState<Record<string, number>>({});

  const clear = async ({ id, file, width, height }: Picture) => {
    const canvas = drawImage(await openImage(file), { size: { width, height } });
    const context = canvas.getContext("2d")!;
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
    const from = background[id] ? numbers(background[id]) : edgeColor(pixels);
    const share = clearBackground(pixels, from, reach, inside);
    context.putImageData(pixels, 0, 0);
    setGone((prev) => ({ ...prev, [id]: share }));
    return encodePicture(behind === "color" ? drawImage(canvas, { size: { width, height }, background: color }) : canvas, "image/png");
  };

  return (
    <ImageTool
      tool={findTool("/remove-background")} intro="Clear a plain background from logos, products and drawings." kinds="JPG, PNG or WebP" steps={STEPS} questions={QUESTIONS}
      next={["/crop-images", "/resize-images", "/compress-images", "/png-to-jpg"]} suffix="-no-background" compare
      keyOf={(image) => JSON.stringify([reach, inside, behind === "color" && color, background[image.id]])} convert={clear}
      onClose={() => { setBackground({}); setGone({}); }}
      settings={(image) => {
        const share = gone[image.id];
        return (
          <>
            <div className="flex flex-col gap-5">
              <PanelTitle>Background</PanelTitle>
              <Slider label="How much goes" suffix="%" min={0} max={100} value={reach} onChange={setReach} />
              <Switch label="Clear inside too" hint="Such as holes in letters and handles" checked={inside} onChange={setInside} />
              <Colors
                label="Color to clear" value={background[image.id] ?? ""} onChange={(next) => setBackground((prev) => ({ ...prev, [image.id]: next }))}
                options={[{ name: "White", value: "#ffffff" }, { name: "Black", value: "#000000" }, { name: "Green screen", value: "#00b140" }, { name: "Blue screen", value: "#0047bb" }]}
              />
              <p className="-mt-3 text-sm text-muted">{background[image.id] ? "This picture uses the color you chose." : "Found by itself at the edges. Choose one if it is wrong."}</p>
            </div>
            {share !== undefined && share < 0.01 && <Warning>Almost nothing was cleared. Move the slider to the right, or choose the color yourself.</Warning>}
            {share !== undefined && share > 0.97 && <Warning>Nearly everything was cleared. Move the slider to the left.</Warning>}
            <div className="flex flex-col gap-5">
              <PanelTitle>Behind the picture</PanelTitle>
              <Choices label="Behind the picture" hideLabel columns={2} value={behind} onChange={setBehind} options={[{ value: "nothing", label: "Nothing" }, { value: "color", label: "A color" }]} />
              {behind === "color" && <Colors label="New color" options={BEHIND} value={color} onChange={setColor} />}
            </div>
            <Tip icon={Info}>This works without AI, so only for plain backgrounds.</Tip>
          </>
        );
      }}
    />
  );
}
