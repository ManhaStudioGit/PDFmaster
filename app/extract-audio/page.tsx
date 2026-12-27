"use client";

import SoundsTool from "../components/workspace/SoundsTool";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose your videos", text: "MP4, MOV, WebM or MKV. Pick one or more, or drop them on the page." },
  { title: "Choose the format", text: "MP3 plays everywhere. WAV and FLAC keep the full quality." },
  { title: "Save", text: "Several videos come together in one ZIP file." },
];
const QUESTIONS = [
  { title: "Is my video uploaded?", text: "No. The tool runs in your browser, so your files stay on your device." },
  { title: "Which format should I take?", text: "MP3 for listening, WAV for editing." },
  { title: "Does the video change?", text: "No. You get a new sound file, and the video stays as it is." },
];

export default function ExtractAudioPage() {
  return (
    <SoundsTool
      tool={findTool("/extract-audio")} intro="Save the sound of a video as its own file." steps={STEPS} questions={QUESTIONS}
      next={["/trim-audio", "/mute-video", "/audio-to-wav", "/merge-audio"]}
      formats={["mp3", "m4a", "wav", "flac", "ogg"]}
    />
  );
}
