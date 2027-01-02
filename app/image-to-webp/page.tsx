"use client";

import { Info } from "lucide-react";
import { useState } from "react";
import SizeCompare from "./SizeCompare";
import { Slider } from "../components/ui/Controls";
import ImageTool from "../components/workspace/ImageTool";
import { PanelTitle, Tip, Warning } from "../components/workspace/Workspace";
import { pictureToWebp } from "../lib/images/webp.ts";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose pictures", text: "Pick one or many JPG and PNG files, or drop them on the page." },
  { title: "Set the quality", text: "Compare before and after, and see the real size of the new file." },
  { title: "Save", text: "Save one picture alone, or all of them in a ZIP file." },
];
const QUESTIONS = [
  { title: "Are my pictures uploaded?", text: "No. The tool runs in your browser, so the pictures stay on your device." },
  { title: "Do see-through places stay?", text: "Yes. WebP can be see-through just like PNG, so logos keep their clear background." },
  { title: "Which quality is right?", text: "80 percent suits most photos. Go up for fine drawings, and down when the file has to be very small." },
];

export default function ImageToWebpPage() {
  const [quality, setQuality] = useState(80);
  return (
    <ImageTool
      tool={findTool("/image-to-webp")} intro="Make JPG and PNG pictures smaller by saving them as WebP." kinds="JPG or PNG" steps={STEPS} questions={QUESTIONS}
      next={["/compress-images", "/resize-images", "/webp-converter", "/remove-background"]} compare single
      keyOf={() => `${quality}`} convert={({ file }) => pictureToWebp(file, quality)}
      settings={({ file }, { made, total }) => (
        <>
          <div>
            <PanelTitle>Quality</PanelTitle>
            <div className="mt-3"><Slider label="Quality" suffix="%" min={10} max={100} value={quality} onChange={setQuality} /></div>
          </div>
          <div>
            <PanelTitle>File size</PanelTitle>
            <div className="mt-3"><SizeCompare kind={file.type === "image/png" ? "PNG" : "JPG"} before={file.size} after={made?.blob.size} all={total} /></div>
          </div>
          {made && made.blob.size > file.size
            ? <Warning>This picture gets larger as WebP. Choose a lower quality, or keep the original.</Warning>
            : <Tip icon={Info}>Hidden details, such as where a photo was taken, are not copied to the new file.</Tip>}
        </>
      )}
    />
  );
}
