"use client";

import SoundsTool from "../components/workspace/SoundsTool";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose your recordings", text: "MP3, WAV, AAC, FLAC or OGG. Pick one or more, or drop them on the page." },
  { title: "Choose the quality", text: "192 kbps is good for music. 96 kbps is enough for talking." },
  { title: "Save", text: "Several recordings come together in one ZIP file." },
];
const QUESTIONS = [
  { title: "Is my recording uploaded?", text: "No. The tool runs in your browser, so your files stay on your device." },
  { title: "Does it lose quality?", text: "A little, as every MP3 does. At 320 kbps hardly anyone can hear it." },
  { title: "Are title and artist kept?", text: "No. The new file holds only the sound." },
];

export default function AudioToMp3Page() {
  return (
    <SoundsTool
      tool={findTool("/audio-to-mp3")} intro="MP3 files play on every device." steps={STEPS} questions={QUESTIONS}
      next={["/compress-audio", "/trim-audio", "/merge-audio", "/audio-to-aac"]}
      formats={["mp3"]}
    />
  );
}
