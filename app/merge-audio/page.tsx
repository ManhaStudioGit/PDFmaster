"use client";

import SoundsTool from "../components/workspace/SoundsTool";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose your recordings", text: "MP3, WAV, AAC, FLAC or OGG. Pick one or more, or drop them on the page." },
  { title: "Put them in order", text: "Move them up or down. You can also add a pause between them." },
  { title: "Save", text: "You get one recording with everything in it." },
];
const QUESTIONS = [
  { title: "Is my recording uploaded?", text: "No. The tool runs in your browser, so your files stay on your device." },
  { title: "Can I mix different formats?", text: "Yes. MP3, WAV and the others can go into the same file." },
  { title: "Can they play at the same time?", text: "No. This tool plays them one after the other." },
];

export default function MergeAudioPage() {
  return (
    <SoundsTool
      tool={findTool("/merge-audio")} intro="Put recordings one after the other in one file." steps={STEPS} questions={QUESTIONS}
      next={["/trim-audio", "/compress-audio", "/convert-audio", "/audio-to-mp3"]}
      formats={["mp3", "m4a", "wav", "flac", "ogg"]} join
    />
  );
}
