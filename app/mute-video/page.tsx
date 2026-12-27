"use client";

import MediaTool from "../components/workspace/MediaTool";
import { convertMedia } from "../lib/media/engine";
import { sameVideo } from "../lib/media/formats.ts";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose a video", text: "MP4, MOV, WebM or MKV. Pick it, or drop it on the page." },
  { title: "Check it", text: "Play it to see that it is the right one." },
  { title: "Save", text: "You get the same video without any sound. This takes only a moment." },
];
const QUESTIONS = [
  { title: "Is my video uploaded?", text: "No. The tool runs in your browser, so the video stays on your device." },
  { title: "Do the pictures change?", text: "No. They are copied exactly as they are." },
  { title: "Can the sound come back?", text: "Not from the new file. It is really gone, and not only turned down. Keep your original." },
];

export default function MuteVideoPage() {
  return (
    <MediaTool
      tool={findTool("/mute-video")} intro="Take the sound out. The pictures stay as they are." steps={STEPS} questions={QUESTIONS} needs="sound"
      next={["/trim-video", "/extract-audio", "/compress-video", "/video-to-gif"]} suffix="-silent" kind="video"
      ending={({ file }) => `.${sameVideo(file)}`} contents={() => "No sound"} summary={() => "The sound will be removed"}
      make={({ file }, onProgress, signal) => convertMedia(file, { format: sameVideo(file), sound: false }, onProgress, signal)}
    />
  );
}
