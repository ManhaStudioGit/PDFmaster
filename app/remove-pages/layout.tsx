import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Remove pages from a PDF",
  description: "Take pages out of a PDF and save the rest. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
