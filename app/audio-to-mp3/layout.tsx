import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Audio to MP3",
  description: "Turn WAV, AAC, FLAC and OGG files into MP3. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
