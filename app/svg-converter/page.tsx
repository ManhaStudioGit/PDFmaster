"use client";

import { Info } from "lucide-react";
import { useState } from "react";
import { NumberField } from "../components/ui/Controls";
import ImageTool from "../components/workspace/ImageTool";
import { PictureFormat, encodeOptions, startFormat, type Format } from "../components/workspace/PictureFormat";
import { PanelTitle, Tip } from "../components/workspace/Workspace";
import { convertPicture } from "../lib/images/picture.ts";
import { sizeFor } from "../lib/images/sizes.ts";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose drawings", text: "Pick SVG files, or drop them on the page." },
  { title: "Set the size", text: "A drawing stays sharp at every size." },
  { title: "Save", text: "You get a PNG, JPG or WebP picture for each." },
];
const QUESTIONS = [
  { title: "Are my files uploaded?", text: "No. The tool runs in your browser, so the files stay on your device." },
  { title: "Why does the text look different?", text: "If a drawing uses a font that isn't on your device, another one takes its place." },
  { title: "Which format is right?", text: "PNG keeps empty places see-through. JPG works everywhere, but gets a color behind the drawing." },
];

export default function SvgConverterPage() {
  const [format, setFormat] = useState<Format>(startFormat("image/png"));
  const [width, setWidth] = useState(1000);
  return (
    <ImageTool
      tool={findTool("/svg-converter")} intro="Turn drawings into pictures, sharp at any size." kinds="SVG" steps={STEPS} questions={QUESTIONS}
      next={["/compress-images", "/resize-images", "/webp-converter", "/images-to-pdf"]}
      keyOf={() => JSON.stringify([format, width])}
      convert={(image) => convertPicture(image.file, encodeOptions(format), sizeFor(image, { mode: "pixels", linked: true, side: "width", length: width }))}
      settings={(image) => (
        <>
          <div>
            <PanelTitle>New picture</PanelTitle>
            <span aria-hidden className="mb-1.5 mt-3 block text-sm font-semibold">Width</span>
            <NumberField label="Width, in pixels" suffix="px" min={1} max={16000} value={width} onChange={(next) => setWidth(Math.round(next))} />
            <p className="mt-2 text-sm text-muted">The height follows. This drawing says it is {Math.round(image.width)} × {Math.round(image.height)}.</p>
          </div>
          <PictureFormat types={["image/png", "image/jpeg", "image/webp"]} value={format} onChange={setFormat} />
          <Tip icon={Info}>Pictures and fonts that a drawing loads from the web are left out.</Tip>
        </>
      )}
    />
  );
}
