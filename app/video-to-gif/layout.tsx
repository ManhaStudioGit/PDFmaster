import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Video to GIF",
  description: "Turn a part of a video into a moving GIF. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
