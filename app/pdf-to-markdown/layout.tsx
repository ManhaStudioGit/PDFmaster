import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "PDF to Markdown",
  description: "Turn a PDF into clean Markdown text. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
