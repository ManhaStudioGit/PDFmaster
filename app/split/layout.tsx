import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Split PDF",
  description: "Keep only the pages you need and save them as a new PDF. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
