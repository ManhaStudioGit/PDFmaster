import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Document OCR",
  description: "Read the text in photos and scans, in English and Bangla. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
