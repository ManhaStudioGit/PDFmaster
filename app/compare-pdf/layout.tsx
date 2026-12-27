import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Compare PDF",
  description: "See what changed between two PDFs, in words and in pictures. Free, and your files stay on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
