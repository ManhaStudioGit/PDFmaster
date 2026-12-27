"use client";

import ConvertVideo from "../components/workspace/ConvertVideo";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose a video", text: "MP4, MOV, WebM or MKV. Pick it, or drop it on the page." },
  { title: "Choose the quality", text: "Small is often enough for a website." },
  { title: "Save", text: "You get a WebM file. Keep the page open while it is made." },
];
const QUESTIONS = [
  { title: "Is my video uploaded?", text: "No. The tool runs in your browser, so the video stays on your device." },
  { title: "Why WebM?", text: "All new browsers play it, and it is often smaller than MP4 at the same quality." },
  { title: "Where doesn't it play?", text: "Some older phones and video programs can't open WebM. Use MP4 for those." },
];

export default function VideoToWebmPage() {
  return (
    <ConvertVideo
      tool={findTool("/video-to-webm")} intro="Small videos for websites." steps={STEPS} questions={QUESTIONS}
      next={["/video-to-mp4", "/compress-video", "/video-to-gif", "/trim-video"]} format="webm" copies={["vp8", "vp9", "av1"]}
    />
  );
}
