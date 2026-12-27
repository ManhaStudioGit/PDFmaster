"use client";

import { Info } from "lucide-react";
import ConvertImages from "../components/workspace/ConvertImages";
import { Tip } from "../components/workspace/Workspace";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose pictures", text: "Pick PNG files, or drop them on the page." },
  { title: "Set the quality", text: "You see the new picture and its real size right away." },
  { title: "Save", text: "You get one JPG, or all of them in a ZIP file." },
];
const QUESTIONS = [
  { title: "Are my pictures uploaded?", text: "No. The tool runs in your browser, so the pictures stay on your device." },
  { title: "What about see-through places?", text: "JPG has none. They get a color, which you can choose." },
  { title: "Which quality is right?", text: "Between 80 and 90 percent, most people see no difference." },
];

export default function PngToJpgPage() {
  return (
    <ConvertImages
      tool={findTool("/png-to-jpg")} intro="Save PNG pictures as smaller JPG files." kinds="PNG" types={["image/jpeg"]} steps={STEPS} questions={QUESTIONS}
      next={["/jpg-to-png", "/compress-images", "/webp-converter", "/images-to-pdf"]}
    >
      <Tip icon={Info}>JPG is best for photos. Screenshots and drawings look sharper as PNG.</Tip>
    </ConvertImages>
  );
}
