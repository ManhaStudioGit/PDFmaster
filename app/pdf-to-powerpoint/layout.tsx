import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "PDF to PowerPoint",
  description: "Make a presentation with each page of a PDF as a slide. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
