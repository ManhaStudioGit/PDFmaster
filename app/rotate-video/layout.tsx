import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Rotate video",
  description: "Turn or mirror a video. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
