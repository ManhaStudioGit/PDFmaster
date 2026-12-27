"use client";

import SoundsTool from "../components/workspace/SoundsTool";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose your recordings", text: "MP3, WAV, AAC, FLAC or OGG. Pick one or more, or drop them on the page." },
  { title: "Check the size", text: "FLAC is about half as large as WAV." },
  { title: "Save", text: "Several recordings come together in one ZIP file." },
];
const QUESTIONS = [
  { title: "Is my recording uploaded?", text: "No. The tool runs in your browser, so your files stay on your device." },
  { title: "Does an MP3 get better as FLAC?", text: "No. FLAC keeps what is there, but it can't bring back what the MP3 left out." },
  { title: "Can everything play FLAC?", text: "New phones and computers can. Some car radios can't." },
];

export default function AudioToFlacPage() {
  return (
    <SoundsTool
      tool={findTool("/audio-to-flac")} intro="Smaller than WAV, without losing anything." steps={STEPS} questions={QUESTIONS}
      next={["/audio-to-wav", "/audio-to-mp3", "/merge-audio", "/trim-audio"]}
      formats={["flac"]}
    />
  );
}
