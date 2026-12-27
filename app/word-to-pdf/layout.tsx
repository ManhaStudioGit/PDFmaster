import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Word to PDF",
  description: "Turn a .docx file into a PDF. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
