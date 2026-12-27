"use client";

import { Info } from "lucide-react";
import ConvertImages from "../components/workspace/ConvertImages";
import { Tip } from "../components/workspace/Workspace";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose pictures", text: "Pick JPG files, or drop them on the page." },
  { title: "Look at them", text: "They are changed right away." },
  { title: "Save", text: "You get one PNG, or all of them in a ZIP file." },
];
const QUESTIONS = [
  { title: "Are my pictures uploaded?", text: "No. The tool runs in your browser, so the pictures stay on your device." },
  { title: "Do they get better?", text: "No. PNG keeps the picture exactly as it is now, but it can't bring back what JPG took away." },
  { title: "Why are the files larger?", text: "PNG stores every pixel. That is good for editing, but photos take more space." },
];

export default function JpgToPngPage() {
  return (
    <ConvertImages
      tool={findTool("/jpg-to-png")} intro="Save JPG pictures as PNG files." kinds="JPG" types={["image/png"]} steps={STEPS} questions={QUESTIONS}
      next={["/png-to-jpg", "/remove-background", "/compress-images", "/images-to-pdf"]}
    >
      <Tip icon={Info}>PNG files of photos are larger than JPG files. Use PNG when you want to go on editing.</Tip>
    </ConvertImages>
  );
}
