import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Video to MP3",
  description: "Save the sound of a video as MP3. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
