"use client";

import { useState } from "react";
import { Choices, Switch } from "../components/ui/Controls";
import MediaTool from "../components/workspace/MediaTool";
import { convertMedia } from "../lib/media/engine";
import { clock, sameVideo, type VideoFormat } from "../lib/media/formats.ts";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose a video", text: "MP4, MOV, WebM or MKV. Pick it, or drop it on the page." },
  { title: "Set the start and end", text: "Drag the two handles, or type the times." },
  { title: "Save", text: "You get only the part between the handles." },
];
const QUESTIONS = [
  { title: "Is my video uploaded?", text: "No. The tool runs in your browser, so the video stays on your device." },
  { title: "Does it lose quality?", text: "Hardly. Cuts have to be exact, so the pictures are usually written again in high quality." },
  { title: "Can I cut out the middle?", text: "Not in one step. This tool keeps one part and removes what is before and after it." },
];

export default function TrimVideoPage() {
  const [sound, setSound] = useState(true);
  const [format, setFormat] = useState<VideoFormat | null>(null);
  return (
    <MediaTool
      tool={findTool("/trim-video")} intro="Keep only the part you need." steps={STEPS} questions={QUESTIONS} timeline
      next={["/compress-video", "/video-to-gif", "/mute-video", "/extract-audio"]} suffix="-part" kind="video"
      ending={({ file }) => `.${format ?? sameVideo(file)}`}
      contents={({ part }) => `${clock(part.end - part.start, true)} long`} summary={({ part, duration }) => `${clock(part.end - part.start, true)} of ${clock(duration, true)}`}
      make={({ file, part }, onProgress, signal) => convertMedia(file, { format: format ?? sameVideo(file), part, ...(!sound && { sound: false }) }, onProgress, signal)}
      settings={(media) => (
        <>
          {media.sound && <Switch label="Keep the sound" checked={sound} onChange={setSound} />}
          <Choices label="Save as" columns={2} value={format ?? sameVideo(media.file)} onChange={setFormat} options={[{ value: "mp4", label: "MP4" }, { value: "webm", label: "WebM" }]} />
        </>
      )}
    />
  );
}
