import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Compress PDF",
  description: "Make a PDF with photos or scans smaller and keep its text. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
