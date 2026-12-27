"use client";

import { useState } from "react";
import { Choices, NumberField } from "../components/ui/Controls";
import MediaTool, { type OpenMedia } from "../components/workspace/MediaTool";
import { PanelTitle, Warning } from "../components/workspace/Workspace";
import { convertMedia } from "../lib/media/engine";
import { even, sameVideo } from "../lib/media/formats.ts";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose a video", text: "MP4, MOV, WebM or MKV. Pick it, or drop it on the page." },
  { title: "Choose the size", text: "A ready size, or your own width and height." },
  { title: "Save", text: "You get a new video. Keep the page open while it is made." },
];
const QUESTIONS = [
  { title: "Is my video uploaded?", text: "No. The tool runs in your browser, so the video stays on your device." },
  { title: "Can it get larger?", text: "Yes, but it doesn't get sharper. Making it smaller works better." },
  { title: "What if the shape differs?", text: "Choose between cutting the edges and adding black ones. Nothing is stretched." },
];
const SIZES = {
  "1080": { label: "1080p", hint: "Screens and TVs", short: 1080 },
  "720": { label: "720p", hint: "Phones and tablets", short: 720 },
  "480": { label: "480p", hint: "Slow connections", short: 480 },
  square: { label: "Square", hint: "1080 × 1080, for posts", width: 1080, height: 1080 },
  story: { label: "Story", hint: "1080 × 1920, upright", width: 1080, height: 1920 },
  own: { label: "Your own size", hint: "Type the width and height" },
};
type SizeName = keyof typeof SIZES;

export default function ResizeVideoPage() {
  const [name, setName] = useState<SizeName>("720");
  const [own, setOwn] = useState({ width: 1280, height: 720 });
  const [fit, setFit] = useState<"cover" | "contain">("contain");
  const sizeOf = ({ video }: OpenMedia) => {
    const size = SIZES[name];
    if ("short" in size) {
      const scale = size.short / Math.min(video!.width, video!.height);
      return { width: even(video!.width * scale), height: even(video!.height * scale) };
    }
    return "width" in size ? { width: size.width, height: size.height } : { width: even(own.width), height: even(own.height) };
  };
  const words = (media: OpenMedia) => `${sizeOf(media).width} × ${sizeOf(media).height}`;
  return (
    <MediaTool
      tool={findTool("/resize-video")} intro="Change the width and height of a video." steps={STEPS} questions={QUESTIONS}
      next={["/compress-video", "/trim-video", "/rotate-video", "/video-to-mp4"]} suffix="-resized" kind="video"
      ending={({ file }) => `.${sameVideo(file)}`} contents={words} summary={(media) => `${media.video!.width} × ${media.video!.height} becomes ${words(media)}`}
      make={(media, onProgress, signal) => convertMedia(media.file, { format: sameVideo(media.file), video: { ...sizeOf(media), fit, encoding: { quality: 0.7 } } }, onProgress, signal)}
      settings={(media) => {
        const { width, height } = sizeOf(media);
        const { video } = media;
        return (
          <>
            <div>
              <PanelTitle>New size</PanelTitle>
              <div className="mt-3">
                <Choices label="New size" hideLabel value={name} onChange={setName} options={(Object.keys(SIZES) as SizeName[]).map((value) => ({ value, label: SIZES[value].label, hint: SIZES[value].hint }))} />
              </div>
              {name === "own" && (
                <div className="mt-4 grid grid-cols-2 gap-3">
                  {(["width", "height"] as const).map((side) => (
                    <div key={side}>
                      <span aria-hidden className="mb-1.5 block text-sm font-semibold capitalize">{side}</span>
                      <NumberField label={`${side === "width" ? "Width" : "Height"}, in pixels`} suffix="px" min={16} max={4096} value={own[side]} onChange={(value) => setOwn({ ...own, [side]: Math.round(value) })} />
                    </div>
                  ))}
                </div>
              )}
            </div>
            {Math.abs(width / height - video!.width / video!.height) > 0.02 && (
              <Choices label="When the shape differs" columns={2} value={fit} onChange={setFit} options={[{ value: "contain", label: "Black edges" }, { value: "cover", label: "Cut edges" }]} />
            )}
            {width > video!.width && height > video!.height && <Warning>This is larger than the original. The file grows, but the video doesn&apos;t get sharper.</Warning>}
          </>
        );
      }}
    />
  );
}
