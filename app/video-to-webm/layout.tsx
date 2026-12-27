import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Video to WebM",
  description: "Turn videos into small WebM files for websites. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
