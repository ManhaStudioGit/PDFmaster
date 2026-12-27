import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Scan to PDF",
  description: "Take photos of paper with your camera, straighten them and save one PDF. Free, and your photos stay on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
