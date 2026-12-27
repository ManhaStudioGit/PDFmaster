"use client";

import { useState } from "react";
import { Choices } from "../components/ui/Controls";
import MediaTool, { type OpenMedia } from "../components/workspace/MediaTool";
import { PanelTitle } from "../components/workspace/Workspace";
import { convertMedia } from "../lib/media/engine";
import { SHRINK, planShrink, type Shrink } from "../lib/media/videoQuality.ts";
import { formatSize } from "../lib/pageOrder";
import { ReadableError } from "../lib/pdfErrors";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose a video", text: "MP4, MOV, WebM or MKV. Pick it, or drop it on the page." },
  { title: "Choose how small", text: "You see about how large the new file will be." },
  { title: "Save", text: "You get a smaller MP4. Keep the page open while it is made." },
];
const QUESTIONS = [
  { title: "Is my video uploaded?", text: "No. The tool runs in your browser, so the video stays on your device." },
  { title: "How long does it take?", text: "About the length of the video, or more on a slow device. You can stop at any time." },
  { title: "What helps most?", text: "Fewer pixels. A video for a phone or a chat looks fine at 720p." },
];
type Side = "best" | "same" | "1080" | "720" | "480";
const SIDES: { value: Side; label: string }[] = [{ value: "best", label: "Automatic" }, { value: "same", label: "As it is" }, { value: "1080", label: "1080p" }, { value: "720", label: "720p" }, { value: "480", label: "480p" }];

export default function CompressVideoPage() {
  const [level, setLevel] = useState<Shrink>("medium");
  const [side, setSide] = useState<Side>("best");
  const planOf = ({ file, duration, video, sound }: OpenMedia) =>
    planShrink({ size: file.size, duration, width: video!.width, height: video!.height, hasSound: sound !== null }, level, side === "best" ? null : side === "same" ? Infinity : Number(side));
  return (
    <MediaTool
      tool={findTool("/compress-video")} intro="Make a video small enough to send." steps={STEPS} questions={QUESTIONS}
      next={["/trim-video", "/resize-video", "/video-to-gif", "/mute-video"]} suffix="-small" kind="video" ending={() => ".mp4"}
      contents={(media) => `${planOf(media).width} × ${planOf(media).height}, before ${formatSize(media.file.size)}`}
      summary={(media) => `About ${formatSize(planOf(media).expected)}, was ${formatSize(media.file.size)}`}
      make={async (media, onProgress, signal) => {
        const { width, height, bitrate, sound } = planOf(media);
        const made = await convertMedia(media.file, { format: "mp4", video: { width, height, encoding: { bitrate } }, sound: { bitrate: sound } }, onProgress, signal);
        if (made.size >= media.file.size) throw new ReadableError("This video is already very small. A new copy would be larger, so nothing was saved. Try fewer pixels.");
        return made;
      }}
      settings={(media) => (
        <>
          <div>
            <PanelTitle>How small</PanelTitle>
            <div className="mt-3">
              <Choices label="How small" hideLabel value={level} onChange={setLevel} options={(Object.keys(SHRINK) as Shrink[]).map((value) => ({ value, label: SHRINK[value].label, hint: SHRINK[value].hint }))} />
            </div>
          </div>
          <div>
            <Choices
              label="Size of the picture" columns={2} value={side} onChange={setSide}
              options={SIDES.filter(({ value }) => value === "best" || value === "same" || Number(value) < Math.min(media.video!.width, media.video!.height))}
            />
            <p className="mt-2 text-sm text-muted">The new video is {planOf(media).width} × {planOf(media).height}.</p>
          </div>
        </>
      )}
    />
  );
}
