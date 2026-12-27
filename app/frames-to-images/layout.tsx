import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Frames to images",
  description: "Save moments of a video as pictures. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
