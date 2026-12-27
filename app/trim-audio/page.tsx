"use client";

import { useState } from "react";
import { Choices } from "../components/ui/Controls";
import MediaTool from "../components/workspace/MediaTool";
import { convertMedia } from "../lib/media/engine";
import { SOUND_FORMATS, SOUND_QUALITY, clock, type SoundFormat } from "../lib/media/formats.ts";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose a recording", text: "MP3, WAV, AAC, FLAC or OGG. Pick it, or drop it on the page." },
  { title: "Set the start and end", text: "Drag the two handles, or type the times." },
  { title: "Save", text: "You get only the part between the handles." },
];
const QUESTIONS = [
  { title: "Is my recording uploaded?", text: "No. The tool runs in your browser, so the file stays on your device." },
  { title: "Can I make a ringtone?", text: "Yes. Choose up to 30 seconds and save it as MP3 for Android, or as AAC for an iPhone." },
  { title: "Can I cut out the middle?", text: "Save the part before and the part after, then put them together with Merge audio." },
];

export default function TrimAudioPage() {
  const [format, setFormat] = useState<SoundFormat>("mp3");
  return (
    <MediaTool
      tool={findTool("/trim-audio")} intro="Keep only the part you need." steps={STEPS} questions={QUESTIONS} timeline
      next={["/merge-audio", "/compress-audio", "/convert-audio", "/extract-audio"]} suffix="-part" kind="recording"
      ending={() => `.${format}`} contents={({ part }) => `${clock(part.end - part.start, true)} long`}
      summary={({ part, duration }) => `${clock(part.end - part.start, true)} of ${clock(duration, true)}`}
      make={({ file, part }, onProgress, signal) => convertMedia(
        file, { format, part, sound: SOUND_FORMATS[format].lossy ? { bitrate: SOUND_QUALITY.good.bitrate } : {} }, onProgress, signal,
      )}
      settings={() => (
        <Choices label="Save as" value={format} onChange={setFormat} options={(Object.keys(SOUND_FORMATS) as SoundFormat[]).map((value) => ({ value, label: SOUND_FORMATS[value].name, hint: SOUND_FORMATS[value].hint }))} />
      )}
    />
  );
}
