import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Merge audio",
  description: "Join recordings into one file. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
