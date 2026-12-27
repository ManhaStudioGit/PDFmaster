"use client";

import SoundsTool from "../components/workspace/SoundsTool";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose your recordings", text: "MP3, WAV, AAC, FLAC or OGG. Pick one or more, or drop them on the page." },
  { title: "Choose the new format", text: "Each one says what it is good for." },
  { title: "Save", text: "Several recordings come together in one ZIP file." },
];
const QUESTIONS = [
  { title: "Is my recording uploaded?", text: "No. The tool runs in your browser, so your files stay on your device." },
  { title: "Which format should I take?", text: "MP3 if you are not sure. WAV or FLAC if you want to edit it later." },
  { title: "Does it lose quality?", text: "WAV and FLAC keep everything. MP3, AAC and Opus leave out what is hard to hear." },
];

export default function ConvertAudioPage() {
  return (
    <SoundsTool
      tool={findTool("/convert-audio")} intro="Change recordings from one format to another." steps={STEPS} questions={QUESTIONS}
      next={["/compress-audio", "/trim-audio", "/merge-audio", "/extract-audio"]}
      formats={["mp3", "m4a", "wav", "flac", "ogg"]}
    />
  );
}
