import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "HTML to PDF",
  description: "Turn a saved web page into a PDF. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
