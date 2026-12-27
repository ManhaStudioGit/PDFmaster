import type { Metadata } from "next";
import Directory from "./Directory";

export const metadata: Metadata = {
  title: "All tools",
  description: "Every ManhaTools tool: the PDF tools you can use now, and the image, video, audio, document and AI tools that come next.",
};

export default function AllTools() {
  return <Directory />;
}
