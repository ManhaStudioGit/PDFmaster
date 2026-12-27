"use client";

import { Info } from "lucide-react";
import ConvertImages from "../components/workspace/ConvertImages";
import { Tip } from "../components/workspace/Workspace";
import { findTool } from "../lib/tools";

const STEPS = [
  { title: "Choose pictures", text: "Pick WebP, JPG or PNG files, or drop them on the page." },
  { title: "Choose the format", text: "WebP for websites, JPG or PNG for older programs." },
  { title: "Save", text: "You get one picture, or all of them in a ZIP file." },
];
const QUESTIONS = [
  { title: "Are my pictures uploaded?", text: "No. The tool runs in your browser, so the pictures stay on your device." },
  { title: "Why WebP?", text: "It looks the same as JPG or PNG in a smaller file, and it keeps see-through places." },
  { title: "Does it work everywhere?", text: "All browsers show WebP. Safari can open it here, but can't save it. Use Chrome, Edge or Firefox for that." },
];

export default function WebpConverterPage() {
  return (
    <ConvertImages
      tool={findTool("/webp-converter")} intro="Turn pictures into WebP, or WebP into JPG and PNG." kinds="WebP, JPG or PNG" types={["image/webp", "image/jpeg", "image/png"]}
      steps={STEPS} questions={QUESTIONS} next={["/compress-images", "/resize-images", "/png-to-jpg", "/images-to-pdf"]}
    >
      <Tip icon={Info}>A moving WebP becomes a still picture.</Tip>
    </ConvertImages>
  );
}
