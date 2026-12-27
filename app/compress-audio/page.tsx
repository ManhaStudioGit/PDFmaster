"use client";

import SoundsTool from "../components/workspace/SoundsTool";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose your recordings", text: "MP3, WAV, AAC, FLAC or OGG. Pick one or more, or drop them on the page." },
  { title: "Choose how small", text: "The size of each new file is shown before you save." },
  { title: "Save", text: "Several recordings come together in one ZIP file." },
];
const QUESTIONS = [
  { title: "Is my recording uploaded?", text: "No. The tool runs in your browser, so your files stay on your device." },
  { title: "What is best for a voice message?", text: "Talking, with stereo turned into mono. It stays easy to understand." },
  { title: "Which format is the smallest?", text: "Opus sounds best in very small files, but older programs can't play it." },
];

export default function CompressAudioPage() {
  return (
    <SoundsTool
      tool={findTool("/compress-audio")} intro="Make recordings small enough to send." steps={STEPS} questions={QUESTIONS}
      next={["/trim-audio", "/audio-to-mp3", "/merge-audio", "/convert-audio"]}
      formats={["mp3", "m4a", "ogg"]} shrink suffix="-small" levels={[{ label: "Music", bitrate: 128000 }, { label: "Talking", bitrate: 64000 }, { label: "Smallest", bitrate: 40000 }]}
    />
  );
}
