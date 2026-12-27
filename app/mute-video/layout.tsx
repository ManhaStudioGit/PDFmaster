import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mute video",
  description: "Take the sound out of a video. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
