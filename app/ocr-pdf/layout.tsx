import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "OCR PDF",
  description: "Make the text in scanned PDFs searchable, in English and Bangla. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
