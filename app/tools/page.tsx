import type { Metadata } from "next";
import Directory from "./Directory";

export const metadata: Metadata = {
  title: "All tools",
  description: "Every ManhaTools tool for PDFs, pictures, video, sound and documents. They run in your browser.",
};

export default function AllTools() {
  return <Directory />;
}
