import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "PowerPoint to PDF",
  description: "Turn a .pptx file into a PDF with one slide on each page. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
