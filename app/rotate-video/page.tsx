"use client";

import { FlipHorizontal2, RotateCcw, RotateCw } from "lucide-react";
import { useState } from "react";
import Button from "../components/ui/Button";
import { Switch } from "../components/ui/Controls";
import MediaTool from "../components/workspace/MediaTool";
import { PanelTitle } from "../components/workspace/Workspace";
import { convertMedia } from "../lib/media/engine";
import { sameVideo } from "../lib/media/formats.ts";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose a video", text: "MP4, MOV, WebM or MKV. Pick it, or drop it on the page." },
  { title: "Turn it", text: "To the left, to the right or upside down. You can also mirror it." },
  { title: "Save", text: "You get a new video that is the right way up." },
];
const QUESTIONS = [
  { title: "Is my video uploaded?", text: "No. The tool runs in your browser, so the video stays on your device." },
  { title: "Does it lose quality?", text: "Not normally. MP4 files only get a note that says which way up they are." },
  { title: "It is still on its side elsewhere?", text: "A few older programs ignore that note. Switch on \"Turn the pictures themselves\" for those." },
];
type Turn = 0 | 90 | 180 | 270;

export default function RotateVideoPage() {
  const [turn, setTurn] = useState<Turn>(0);
  const [flip, setFlip] = useState(false);
  const [forGood, setForGood] = useState(false);
  const rotate = (by: number) => setTurn((prev) => ((prev + by + 360) % 360) as Turn);
  return (
    <MediaTool
      tool={findTool("/rotate-video")} intro="Turn a video the right way up." steps={STEPS} questions={QUESTIONS}
      next={["/trim-video", "/resize-video", "/compress-video", "/mute-video"]} suffix="-turned" kind="video" ending={({ file }) => `.${sameVideo(file)}`}
      contents={() => [turn && `Turned by ${turn}°`, flip && "Mirrored"].filter(Boolean).join(", ") || "Not turned"}
      summary={() => [turn && `Turned by ${turn}°`, flip && "Mirrored"].filter(Boolean).join(", ") || "Not turned yet"}
      playerStyle={{ transform: `${flip ? "scaleX(-1) " : ""}rotate(${turn}deg) scale(${turn % 180 ? 0.56 : 1})` }}
      make={({ file }, onProgress, signal) => convertMedia(
        file, { format: sameVideo(file), video: { turn, flip, ...(forGood && { encoding: { quality: 0.75 } }) } }, onProgress, signal,
      )}
      settings={() => (
        <>
          <div className="flex flex-col gap-3">
            <PanelTitle>Turn</PanelTitle>
            <div className="grid grid-cols-2 gap-2">
              <Button icon={RotateCcw} onClick={() => rotate(-90)}>Left</Button>
              <Button icon={RotateCw} onClick={() => rotate(90)}>Right</Button>
            </div>
            <Button icon={FlipHorizontal2} aria-pressed={flip} onClick={() => setFlip(!flip)} className="aria-pressed:border-brand aria-pressed:bg-tint aria-pressed:ring-1 aria-pressed:ring-brand">Mirror</Button>
          </div>
          <Switch label="Turn the pictures themselves" hint="Takes longer, but works in old programs too" checked={forGood} onChange={setForGood} />
        </>
      )}
    />
  );
}
