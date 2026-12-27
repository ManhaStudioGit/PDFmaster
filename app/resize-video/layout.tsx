import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Resize video",
  description: "Change the width and height of a video. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
