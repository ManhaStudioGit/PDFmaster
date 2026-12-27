"use client";

import SoundsTool from "../components/workspace/SoundsTool";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose your videos", text: "MP4, MOV, WebM or MKV. Pick one or more, or drop them on the page." },
  { title: "Choose the quality", text: "192 kbps is good for music. 96 kbps is enough for talking." },
  { title: "Save", text: "Several videos come together in one ZIP file." },
];
const QUESTIONS = [
  { title: "Is my video uploaded?", text: "No. The tool runs in your browser, so your files stay on your device." },
  { title: "Can I convert a web video?", text: "Only files that are on your device. The tool can't download from video sites." },
  { title: "Does higher quality sound better?", text: "Only up to the quality of the video. It can't add what was never there." },
];

export default function VideoToMp3Page() {
  return (
    <SoundsTool
      tool={findTool("/video-to-mp3")} intro="Turn videos into MP3 files." steps={STEPS} questions={QUESTIONS}
      next={["/trim-audio", "/compress-audio", "/merge-audio", "/mute-video"]}
      formats={["mp3"]}
    />
  );
}
