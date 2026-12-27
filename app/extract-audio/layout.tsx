import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Extract audio",
  description: "Save only the sound of a video. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
