"use client";

import { useState } from "react";
import { Choices } from "../components/ui/Controls";
import MediaTool, { type OpenMedia } from "../components/workspace/MediaTool";
import { Warning } from "../components/workspace/Workspace";
import { eachFrame } from "../lib/media/engine";
import { clock } from "../lib/media/formats.ts";
import { gifWriter } from "../lib/media/gif.ts";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose a video", text: "MP4, MOV, WebM or MKV. Pick it, or drop it on the page." },
  { title: "Choose a short part", text: "A few seconds work best. Drag the two handles." },
  { title: "Save", text: "You get a GIF that plays again and again." },
];
const QUESTIONS = [
  { title: "Is my video uploaded?", text: "No. The tool runs in your browser, so the video stays on your device." },
  { title: "Why is the file so large?", text: "GIF is an old format that stores much more than a video does. Keep it short and small." },
  { title: "Is there sound?", text: "No. A GIF can't hold any sound." },
];
const WIDTHS = [{ value: "320", label: "320" }, { value: "480", label: "480" }, { value: "720", label: "720" }] as const;
const RATES = [{ value: "8", label: "Calm" }, { value: "12", label: "Normal" }, { value: "20", label: "Smooth" }] as const;

export default function VideoToGifPage() {
  const [width, setWidth] = useState<"320" | "480" | "720">("480");
  const [rate, setRate] = useState<"8" | "12" | "20">("12");
  const sizeOf = ({ video }: OpenMedia) => {
    const wide = Math.min(Number(width), video!.width);
    return { width: Math.round(wide), height: Math.max(1, Math.round((wide * video!.height) / video!.width)) };
  };
  return (
    <MediaTool
      tool={findTool("/video-to-gif")} intro="Turn a few seconds into a moving picture." steps={STEPS} questions={QUESTIONS} timeline={4}
      next={["/trim-video", "/frames-to-images", "/video-to-webm", "/compress-video"]} kind="GIF" ending={() => ".gif"}
      contents={(media) => `${sizeOf(media).width} × ${sizeOf(media).height}, ${clock(media.part.end - media.part.start, true)} long`}
      summary={(media) => `${sizeOf(media).width} × ${sizeOf(media).height}, ${Math.round((media.part.end - media.part.start) * Number(rate))} pictures`}
      make={async (media, onProgress, signal) => {
        const size = sizeOf(media);
        const gif = gifWriter(size.width, size.height, 128);
        await eachFrame(media.file, { part: media.part, rate: Number(rate), ...size }, async (canvas, index, total) => {
          gif.add({ data: canvas.getContext("2d")!.getImageData(0, 0, size.width, size.height).data, duration: 1 / Number(rate) });
          onProgress((index + 1) / total);
          // The page stays usable in between.
          await new Promise((resolve) => setTimeout(resolve));
        }, signal);
        return gif.finish();
      }}
      settings={({ part }) => (
        <>
          {part.end - part.start > 15 && <Warning>This part is long, so the GIF can get very large. A WebM or MP4 is a better choice here.</Warning>}
          <Choices label="Width, in pixels" columns={3} value={width} onChange={setWidth} options={[...WIDTHS]} />
          <Choices label="Movement" columns={3} value={rate} onChange={setRate} options={[...RATES]} />
        </>
      )}
    />
  );
}
