"use client";

import SoundsTool from "../components/workspace/SoundsTool";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose your recordings", text: "MP3, WAV, AAC, FLAC or OGG. Pick one or more, or drop them on the page." },
  { title: "Choose the quality", text: "AAC sounds a little better than MP3 at the same size." },
  { title: "Save", text: "You get .m4a files. Several come together in one ZIP file." },
];
const QUESTIONS = [
  { title: "Is my recording uploaded?", text: "No. The tool runs in your browser, so your files stay on your device." },
  { title: "Why is it called .m4a?", text: "That is the usual name for a file with AAC sound. Phones and computers know it." },
  { title: "Does it lose quality?", text: "A little. Choose High when you want to keep as much as possible." },
];

export default function AudioToAacPage() {
  return (
    <SoundsTool
      tool={findTool("/audio-to-aac")} intro="Small files that sound good on phones." steps={STEPS} questions={QUESTIONS}
      next={["/audio-to-mp3", "/compress-audio", "/trim-audio", "/merge-audio"]}
      formats={["m4a"]}
    />
  );
}
