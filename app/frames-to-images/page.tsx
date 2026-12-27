"use client";

import { useState } from "react";
import { Choices, NumberField } from "../components/ui/Controls";
import MediaTool, { type OpenMedia } from "../components/workspace/MediaTool";
import { PanelTitle } from "../components/workspace/Workspace";
import { encodePicture } from "../lib/images/picture.ts";
import { eachFrame } from "../lib/media/engine";
import { clock } from "../lib/media/formats.ts";
import { count, withoutEnding } from "../lib/pageOrder";
import { findTool } from "../lib/tools";
import { zipFiles } from "../lib/zipFiles";

const STEPS = [
  { title: "Choose a video", text: "MP4, MOV, WebM or MKV. Pick it, or drop it on the page." },
  { title: "Choose the moments", text: "The one you see now, or many at even steps." },
  { title: "Save", text: "You get a picture, or many in a ZIP file." },
];
const QUESTIONS = [
  { title: "Is my video uploaded?", text: "No. The tool runs in your browser, so the video stays on your device." },
  { title: "How sharp are they?", text: "As sharp as the video. A moment with little movement gives the best picture." },
  { title: "JPG or PNG?", text: "JPG is smaller. PNG keeps every detail, which is good for text on a screen." },
];
type Mode = "now" | "every";
const MOST = 500;

export default function FramesToImagesPage() {
  const [mode, setMode] = useState<Mode>("now");
  const [seconds, setSeconds] = useState(1);
  const [type, setType] = useState<"image/jpeg" | "image/png">("image/jpeg");
  const timesOf = ({ part, time, duration }: OpenMedia) => (mode === "now"
    ? [Math.min(time, Math.max(0, duration - 0.05))]
    : Array.from({ length: Math.min(MOST, Math.floor((part.end - part.start) / seconds) + 1) }, (_, index) => part.start + index * seconds).filter((at) => at < duration || at === 0));
  const ending = type === "image/png" ? ".png" : ".jpg";
  const isZip = (media: OpenMedia) => timesOf(media).length > 1;
  return (
    <MediaTool
      tool={findTool("/frames-to-images")} intro="Save moments of a video as pictures." steps={STEPS} questions={QUESTIONS} timeline={mode === "every"}
      next={["/video-to-gif", "/trim-video", "/compress-images", "/images-to-pdf"]} suffix={mode === "now" ? "-picture" : "-pictures"} kind={mode === "now" ? "picture" : "ZIP file"}
      ending={(media) => (isZip(media) ? ".zip" : ending)} contents={(media) => count(timesOf(media).length, "picture")}
      summary={(media) => (mode === "now" ? `The picture at ${clock(media.time, true)}` : count(timesOf(media).length, "picture"))}
      make={async (media, onProgress, signal) => {
        const times = timesOf(media);
        const pictures: { name: string; data: Blob }[] = [];
        await eachFrame(media.file, { part: media.part, times }, async (canvas, index) => {
          const name = `${withoutEnding(media.file.name)}-${clock(times[index], true).replace(/[:.]/g, "-")}${ending}`;
          pictures.push({ name, data: await encodePicture(canvas, type, 0.92) });
          onProgress((index + 1) / times.length);
        }, signal);
        if (pictures.length === 0) throw new Error("No frame was found.");
        return isZip(media) ? zipFiles(pictures) : pictures[0].data;
      }}
      settings={() => (
        <>
          <div className="flex flex-col gap-4">
            <PanelTitle>Which moments</PanelTitle>
            <Choices
              label="Which moments" hideLabel value={mode} onChange={setMode}
              options={[{ value: "now", label: "The one you see now", hint: "Play the video or drag its line to the moment." }, { value: "every", label: "Many, at even steps", hint: `From the part between the handles, at most ${MOST}.` }]}
            />
            {mode === "every" && (
              <div>
                <span aria-hidden className="mb-1.5 block text-sm font-semibold">One picture every</span>
                <NumberField label="Seconds between pictures" suffix="seconds" min={0.1} max={600} value={seconds} onChange={setSeconds} />
              </div>
            )}
          </div>
          <Choices label="Save as" columns={2} value={type} onChange={setType} options={[{ value: "image/jpeg", label: "JPG" }, { value: "image/png", label: "PNG" }]} />
        </>
      )}
    />
  );
}
