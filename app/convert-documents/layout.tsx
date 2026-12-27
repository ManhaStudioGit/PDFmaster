import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Convert documents",
  description: "Change Word, text, Markdown and HTML files into one another. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
