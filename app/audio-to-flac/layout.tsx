import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Audio to FLAC",
  description: "Turn recordings into FLAC files. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
