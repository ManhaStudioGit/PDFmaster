import type { Metadata } from "next";
import StructuredData from "../components/site/StructuredData";
import { listData } from "../lib/structuredData";
import { ALL_TOOLS } from "../lib/tools";
import Directory from "./Directory";

export const metadata: Metadata = {
  title: `All ${ALL_TOOLS.length} Free Online Tools, No Upload`,
  description: `${ALL_TOOLS.length} tools for PDFs, pictures, video, sound and documents. Free to start, no sign-up, and your files stay on your device.`,
};

export default function AllTools() {
  return <><StructuredData data={[listData("All tools", "/tools", ALL_TOOLS)]} /><Directory /></>;
}
