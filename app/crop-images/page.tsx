"use client";

import { Maximize, Move } from "lucide-react";
import { useState } from "react";
import Button from "../components/ui/Button";
import { NumberField } from "../components/ui/Controls";
import CropFrame from "../components/workspace/CropFrame";
import ImageTool from "../components/workspace/ImageTool";
import { PictureFormat, encodeOptions, formatFor, type Format } from "../components/workspace/PictureFormat";
import { PanelTitle, Tip } from "../components/workspace/Workspace";
import { WHOLE, largestBox } from "../lib/cropBox.ts";
import { drawImage, encodePicture, openImage } from "../lib/images/picture.ts";
import type { Box } from "../lib/pdf/geometry.ts";
import { findTool } from "../lib/tools";
import { useHistory } from "../lib/useHistory";
import type { Picture } from "../lib/useImages";

const STEPS = [
  { title: "Choose pictures", text: "Pick them, or drop them on the page." },
  { title: "Place the frame", text: "Drag its corners, or choose a shape such as a square." },
  { title: "Save", text: "You get one picture, or all of them in a ZIP file." },
];
const QUESTIONS = [
  { title: "Are my pictures uploaded?", text: "No. The tool runs in your browser, so the pictures stay on your device." },
  { title: "Is the rest really gone?", text: "Yes. The new picture holds only what is inside the frame." },
  { title: "Can each picture differ?", text: "Yes. Every picture has its own frame. Use the button to give all of them the same one." },
];
const SHAPES = [
  { name: "Free" }, { name: "Square", ratio: 1 }, { name: "4 : 3", ratio: 4 / 3 }, { name: "3 : 4", ratio: 3 / 4 },
  { name: "16 : 9", ratio: 16 / 9 }, { name: "9 : 16", ratio: 9 / 16 },
];
/** The frame as shares of the picture, with the shape it keeps. */
type Crop = { box: Box; shape: string };
const NOTHING: Crop = { box: WHOLE, shape: "Free" };

const partOf = ({ width, height }: Picture, box: Box): Box => {
  const x = Math.round(box.x * width);
  const y = Math.round(box.y * height);
  return { x, y, width: Math.max(1, Math.min(width - x, Math.round(box.width * width))), height: Math.max(1, Math.min(height - y, Math.round(box.height * height))) };
};
const withShape = (image: Picture, shape: string, box: Box): Crop => {
  const ratio = SHAPES.find(({ name }) => name === shape)?.ratio;
  return { shape, box: ratio ? largestBox((ratio * image.height) / image.width) : box };
};

export default function CropImagesPage() {
  const history = useHistory<Record<string, Crop>>({});
  const [draft, setDraft] = useState<Box | null>(null);
  const [formats, setFormats] = useState<Record<string, Format>>({});
  const cropOf = (image: Picture) => history.value[image.id] ?? NOTHING;
  const formatOf = (image: Picture) => formats[image.id] ?? formatFor(image.file);
  const setCrop = (image: Picture, crop: Crop) => {
    setDraft(null);
    history.change((prev) => ({ ...prev, [image.id]: crop }));
  };

  return (
    <ImageTool
      tool={findTool("/crop-images")} intro="Cut away what you don't need." kinds="JPG, PNG, WebP, GIF, BMP, AVIF or SVG" steps={STEPS} questions={QUESTIONS}
      next={["/resize-images", "/compress-images", "/watermark-images", "/images-to-pdf"]} suffix="-cropped" history={history}
      keyOf={(image) => JSON.stringify([cropOf(image).box, formatOf(image)])}
      convert={async (image) => {
        const part = partOf(image, cropOf(image).box);
        const { type, quality, background } = encodeOptions(formatOf(image));
        return encodePicture(drawImage(await openImage(image.file), { size: part, part, background: type === "image/jpeg" ? background : undefined }), type, quality);
      }}
      onClose={() => { history.reset({}); setDraft(null); setFormats({}); }}
      overlay={(image) => {
        const { box, shape } = cropOf(image);
        const ratio = SHAPES.find(({ name }) => name === shape)?.ratio;
        return <CropFrame key={image.id} box={draft ?? box} ratio={ratio && (ratio * image.height) / image.width} onChange={setDraft} onDone={(next) => setCrop(image, { box: next, shape })} />;
      }}
      settings={(image, { images }) => {
        const crop = cropOf(image);
        const part = partOf(image, draft ?? crop.box);
        const setSide = (side: "width" | "height", pixels: number) => {
          const size = { width: part.width, height: part.height, [side]: Math.min(image[side], Math.round(pixels)) };
          const x = Math.min(part.x, image.width - size.width);
          const y = Math.min(part.y, image.height - size.height);
          setCrop(image, { shape: "Free", box: { x: x / image.width, y: y / image.height, width: size.width / image.width, height: size.height / image.height } });
        };
        return (
          <>
            <div className="flex flex-col gap-4">
              <PanelTitle>Shape</PanelTitle>
              <ul className="grid grid-cols-3 gap-2">
                {SHAPES.map(({ name }) => (
                  <li key={name}>
                    <Button aria-pressed={crop.shape === name} onClick={() => setCrop(image, withShape(image, name, crop.box))} className="w-full px-1 aria-pressed:border-brand aria-pressed:bg-tint aria-pressed:ring-1 aria-pressed:ring-brand">{name}</Button>
                  </li>
                ))}
              </ul>
              <div className="grid grid-cols-2 gap-3">
                {(["width", "height"] as const).map((side) => (
                  <div key={side}>
                    <span aria-hidden className="mb-1.5 block text-sm font-semibold capitalize">{side}</span>
                    <NumberField label={`${side === "width" ? "Width" : "Height"}, in pixels`} suffix="px" min={1} max={image[side]} value={part[side]} onChange={(pixels) => setSide(side, pixels)} />
                  </div>
                ))}
              </div>
              <Button icon={Maximize} onClick={() => setCrop(image, NOTHING)} disabled={crop.box === WHOLE}>Show the whole picture</Button>
              {images.length > 1 && (
                <Button
                  onClick={() => history.change(() => Object.fromEntries(images.map((other) => [other.id, crop.shape === "Free" || other === image ? crop : withShape(other, crop.shape, crop.box)])))}
                >
                  Use for all {images.length} pictures
                </Button>
              )}
            </div>
            <PictureFormat value={formatOf(image)} onChange={(format) => setFormats((prev) => ({ ...prev, [image.id]: format }))} />
            <Tip icon={Move}>Drag the frame or its corners. The arrow keys work too.</Tip>
          </>
        );
      }}
    />
  );
}
