import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Audio to AAC",
  description: "Turn recordings into small AAC files. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
