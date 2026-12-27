"use client";

import { Link2, Link2Off, Info } from "lucide-react";
import { useState } from "react";
import Button, { IconButton } from "../components/ui/Button";
import { Choices, NumberField, Slider, Switch } from "../components/ui/Controls";
import ImageTool from "../components/workspace/ImageTool";
import { PictureFormat, encodeOptions, formatFor, type Format } from "../components/workspace/PictureFormat";
import { PanelTitle, Tip } from "../components/workspace/Workspace";
import { drawImage, encodePicture, openImage } from "../lib/images/picture.ts";
import { fitBytes, placeIn, sizeFor, type Fit, type NewSize } from "../lib/images/sizes.ts";
import { findTool } from "../lib/tools";
import type { Picture } from "../lib/useImages";

const STEPS = [
  { title: "Choose pictures", text: "Pick them, or drop them on the page." },
  { title: "Set the size", text: "In pixels, in percent, or as the largest file you can use." },
  { title: "Save", text: "You get one picture, or all of them in a ZIP file." },
];
const QUESTIONS = [
  { title: "Are my pictures uploaded?", text: "No. The tool runs in your browser, so the pictures stay on your device." },
  { title: "Can I make them larger?", text: "Yes, but a larger picture doesn't get sharper. Making it smaller works better." },
  { title: "What about hidden details?", text: "The new pictures have no place, date or camera details in them." },
];
const READY: { name: string; size: NewSize }[] = [
  { name: "Square post", size: { mode: "pixels", linked: false, width: 1080, height: 1080, fit: "cut" } },
  { name: "Web, wide", size: { mode: "pixels", linked: false, width: 1600, height: 900, fit: "cut" } },
  { name: "Story", size: { mode: "pixels", linked: false, width: 1080, height: 1920, fit: "cut" } },
  { name: "Email", size: { mode: "pixels", linked: true, side: "width", length: 800 } },
];
const FITS: { value: Fit; label: string; hint: string }[] = [
  { value: "cut", label: "Cut the edges", hint: "Fills the new shape." },
  { value: "edges", label: "Add empty edges", hint: "Shows all of the picture." },
  { value: "stretch", label: "Stretch", hint: "Changes the shape of things." },
];
type Mode = "pixels" | "percent" | "file";
type Settings = { mode: Mode; pixels: NewSize & { mode: "pixels" }; percent: number; kilobytes: number; format: Format };

const startFor = (image: Picture): Settings => ({
  mode: "pixels", pixels: { mode: "pixels", linked: true, side: "width", length: Math.min(1200, image.width) }, percent: 50, kilobytes: 500, format: formatFor(image.file),
});

async function resize({ file, width, height }: Picture, { mode, pixels, percent, kilobytes, format }: Settings) {
  const image = await openImage(file);
  const { type, quality, background } = encodeOptions(format);
  const behind = type === "image/jpeg" ? background : undefined;
  if (mode === "file") {
    return fitBytes(kilobytes * 1000, (scale, tried) => encodePicture(
      drawImage(image, { size: { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }, background: behind }), type, tried,
    ), type !== "image/png");
  }
  const size = sizeFor({ width, height }, mode === "percent" ? { mode, percent } : pixels);
  const fit = mode === "pixels" && !pixels.linked ? pixels.fit : "stretch";
  return encodePicture(drawImage(image, { size, ...placeIn({ width, height }, size, fit), background: behind }), type, quality);
}

export default function ResizeImagesPage() {
  /** Used for all pictures, except those with settings of their own. */
  const [shared, setShared] = useState<Settings | null>(null);
  const [own, setOwn] = useState<Record<string, Settings>>({});
  const [forAll, setForAll] = useState(true);
  const settingsOf = (image: Picture) => own[image.id] ?? shared ?? startFor(image);

  return (
    <ImageTool
      tool={findTool("/resize-images")} intro="Give pictures the exact size you need." kinds="JPG, PNG, WebP, GIF, BMP, AVIF or SVG" steps={STEPS} questions={QUESTIONS}
      next={["/compress-images", "/crop-images", "/png-to-jpg", "/images-to-pdf"]} suffix="-resized"
      keyOf={(image) => JSON.stringify(settingsOf(image))} convert={(image) => resize(image, settingsOf(image))}
      onClose={() => { setShared(null); setOwn({}); setForAll(true); }}
      settings={(image, { images, made }) => {
        const value = settingsOf(image);
        const { mode, pixels, percent, kilobytes, format } = value;
        const set = (change: Partial<Settings>) => {
          const next = { ...value, ...change };
          if (forAll) setShared(next);
          else setOwn((prev) => ({ ...prev, [image.id]: next }));
        };
        const size = sizeFor(image, pixels);
        const setSide = (side: "width" | "height", length: number) =>
          set({ pixels: pixels.linked ? { mode: "pixels", linked: true, side, length } : { ...pixels, [side]: length } });
        const larger = made && (made.width > image.width || made.height > image.height);
        return (
          <>
            <div className="flex flex-col gap-5">
              <PanelTitle>New size</PanelTitle>
              <Choices
                label="Set the size in" hideLabel columns={3} value={mode} onChange={(next) => set({ mode: next })}
                options={[{ value: "pixels", label: "Pixels" }, { value: "percent", label: "Percent" }, { value: "file", label: "File size" }]}
              />
              {mode === "pixels" && (
                <>
                  <div className="flex items-end gap-1">
                    {(["width", "height"] as const).map((side) => (
                      <div key={side} className={`min-w-0 flex-1 ${side === "height" ? "order-3" : ""}`}>
                        <span aria-hidden className="mb-1.5 block text-sm font-semibold capitalize">{side}</span>
                        <NumberField label={`${side === "width" ? "Width" : "Height"}, in pixels`} suffix="px" min={1} max={16000} value={size[side]} onChange={(length) => setSide(side, Math.round(length))} />
                      </div>
                    ))}
                    <IconButton
                      label="Keep the shape" icon={pixels.linked ? Link2 : Link2Off} aria-pressed={pixels.linked} className="order-2"
                      onClick={() => set({ pixels: pixels.linked ? { mode: "pixels", linked: false, ...size, fit: "cut" } : { mode: "pixels", linked: true, side: "width", length: size.width } })}
                    />
                  </div>
                  <div>
                    <h3 className="mb-2.5 text-sm font-semibold">Ready sizes</h3>
                    <ul className="grid grid-cols-2 gap-2">
                      {READY.map((ready) => (
                        <li key={ready.name}>
                          <Button
                            aria-pressed={JSON.stringify(ready.size) === JSON.stringify(pixels)} onClick={() => set({ pixels: ready.size as Settings["pixels"] })}
                            className="w-full px-2 aria-pressed:border-brand aria-pressed:bg-tint aria-pressed:ring-1 aria-pressed:ring-brand"
                          >
                            {ready.name}
                          </Button>
                        </li>
                      ))}
                    </ul>
                  </div>
                  {!pixels.linked && <Choices label="When the shape differs" value={pixels.fit} onChange={(fit) => set({ pixels: { ...pixels, fit } })} options={FITS} />}
                </>
              )}
              {mode === "percent" && <Slider label="Of the size it has now" suffix="%" min={1} max={200} value={percent} onChange={(next) => set({ percent: next })} />}
              {mode === "file" && (
                <div>
                  <span aria-hidden className="mb-1.5 block text-sm font-semibold">Largest file</span>
                  <NumberField label="Largest file, in kilobytes" suffix="KB" min={5} max={100000} value={kilobytes} onChange={(next) => set({ kilobytes: next })} />
                  <p className="mt-2 text-sm text-muted">The quality goes down first. If that isn&apos;t enough, the picture gets smaller too.</p>
                </div>
              )}
            </div>
            <PictureFormat value={format} onChange={(next) => set({ format: next })} />
            {images.length > 1 && (
              <Switch
                label={`Use for all ${images.length} pictures`} checked={forAll}
                onChange={(next) => {
                  setForAll(next);
                  if (next) {
                    setShared(value);
                    setOwn({});
                  } else setOwn(Object.fromEntries(images.map((other) => [other.id, settingsOf(other)])));
                }}
              />
            )}
            {larger && <Tip icon={Info}>This makes the picture larger than it was. It doesn&apos;t get sharper.</Tip>}
            {mode === "file" && made && made.blob.size > kilobytes * 1000 && <Tip icon={Info}>This is as small as it gets. Try JPG or WebP for smaller files.</Tip>}
          </>
        );
      }}
    />
  );
}
