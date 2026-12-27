"use client";

import SoundsTool from "../components/workspace/SoundsTool";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose your recordings", text: "MP3, WAV, AAC, FLAC or OGG. Pick one or more, or drop them on the page." },
  { title: "Check the size", text: "WAV files are large, about 10 MB for each minute of stereo." },
  { title: "Save", text: "Several recordings come together in one ZIP file." },
];
const QUESTIONS = [
  { title: "Is my recording uploaded?", text: "No. The tool runs in your browser, so your files stay on your device." },
  { title: "Does an MP3 get better as WAV?", text: "No. It keeps the quality it has, but editing it doesn't make it worse." },
  { title: "What kind of WAV is it?", text: "16 bit, which every audio program can open." },
];

export default function AudioToWavPage() {
  return (
    <SoundsTool
      tool={findTool("/audio-to-wav")} intro="Full quality for editing." steps={STEPS} questions={QUESTIONS}
      next={["/trim-audio", "/merge-audio", "/audio-to-flac", "/audio-to-mp3"]}
      formats={["wav"]}
    />
  );
}
