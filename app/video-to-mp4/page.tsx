"use client";

import ConvertVideo from "../components/workspace/ConvertVideo";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose a video", text: "MP4, MOV, WebM or MKV. Pick it, or drop it on the page." },
  { title: "Choose the quality", text: "Many videos can be copied without any loss. The tool tells you." },
  { title: "Save", text: "You get an MP4 file. Keep the page open while it is made." },
];
const QUESTIONS = [
  { title: "Is my video uploaded?", text: "No. The tool runs in your browser, so the video stays on your device." },
  { title: "How long does it take?", text: "Copying takes seconds. Otherwise count on about the length of the video, or more on a slow device." },
  { title: "Which videos don't work?", text: "AVI, WMV and copy-protected videos can't be opened here." },
];

export default function VideoToMp4Page() {
  return (
    <ConvertVideo
      tool={findTool("/video-to-mp4")} intro="Save a video so it plays almost everywhere." steps={STEPS} questions={QUESTIONS}
      next={["/compress-video", "/trim-video", "/video-to-mp3", "/resize-video"]} format="mp4" copies={["avc"]}
    />
  );
}
