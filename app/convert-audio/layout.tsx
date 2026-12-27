import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Convert audio",
  description: "Change recordings between MP3, AAC, WAV, FLAC and Opus. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
