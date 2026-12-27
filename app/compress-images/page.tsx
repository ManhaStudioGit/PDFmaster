"use client";

import { Info } from "lucide-react";
import { useState } from "react";
import { Choices, Switch } from "../components/ui/Controls";
import ImageTool from "../components/workspace/ImageTool";
import { PanelTitle, Tip } from "../components/workspace/Workspace";
import { drawImage, encodePicture, openImage, sameType } from "../lib/images/picture.ts";
import { smallPng } from "../lib/images/smallPng.ts";
import { findTool } from "../lib/tools";
import type { Picture } from "../lib/useImages";

const STEPS = [
  { title: "Choose pictures", text: "Pick JPG, PNG or WebP files, or drop them on the page." },
  { title: "Choose how small", text: "You see the new picture and its real size right away." },
  { title: "Save", text: "You get one picture, or all of them in a ZIP file." },
];
const QUESTIONS = [
  { title: "Are my pictures uploaded?", text: "No. The tool runs in your browser, so the pictures stay on your device." },
  { title: "Will I see a difference?", text: "Hardly, with \"Balanced\". Look at the picture before and after, then decide." },
  { title: "How do PNG files get smaller?", text: "They keep their see-through places, but get fewer colors. Photos stored as PNG shrink much more as WebP." },
];
const LEVELS = {
  light: { label: "Best look", hint: "A little smaller", quality: 0.85, colors: 256 },
  medium: { label: "Balanced", hint: "Good for most pictures", quality: 0.7, colors: 128 },
  strong: { label: "Smallest", hint: "You may see a difference", quality: 0.45, colors: 32 },
};
type Level = keyof typeof LEVELS;
const LONG_SIDE = 2560;

async function compress({ file, width, height }: Picture, level: Level, webp: boolean, limited: boolean) {
  const type = webp ? "image/webp" : sameType(file);
  const scale = limited ? Math.min(1, LONG_SIDE / Math.max(width, height)) : 1;
  const canvas = drawImage(await openImage(file), { size: { width: Math.round(width * scale), height: Math.round(height * scale) } });
  const { quality, colors } = LEVELS[level];
  const made = type === "image/png"
    ? await smallPng(canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height), colors)
    : await encodePicture(canvas, type, quality);
  // Some pictures are as small as they get.
  return made.size >= file.size && scale === 1 && type === file.type ? file : made;
}

export default function CompressImagesPage() {
  const [level, setLevel] = useState<Level>("medium");
  const [webp, setWebp] = useState(false);
  const [limited, setLimited] = useState(false);
  return (
    <ImageTool
      tool={findTool("/compress-images")} intro="Make pictures smaller, and see the result first." kinds="JPG, PNG or WebP" steps={STEPS} questions={QUESTIONS}
      next={["/resize-images", "/webp-converter", "/remove-metadata", "/images-to-pdf"]} suffix="-small" compare
      keyOf={() => `${level} ${webp} ${limited}`} convert={(image) => compress(image, level, webp, limited)}
      settings={(image, { made }) => (
        <>
          <div>
            <PanelTitle>How small</PanelTitle>
            <div className="mt-3">
              <Choices label="How small" hideLabel value={level} onChange={setLevel} options={(Object.keys(LEVELS) as Level[]).map((value) => ({ value, label: LEVELS[value].label, hint: LEVELS[value].hint }))} />
            </div>
          </div>
          <div className="flex flex-col gap-4">
            <Switch label="Save as WebP" hint="Smaller, for websites and newer programs" checked={webp} onChange={setWebp} />
            <Switch label="Shrink very large pictures" hint={`At most ${LONG_SIDE} pixels on the long side`} checked={limited} onChange={setLimited} />
          </div>
          {made?.blob === image.file && <Tip icon={Info}>This picture is already small. It stays as it is.</Tip>}
        </>
      )}
    />
  );
}
