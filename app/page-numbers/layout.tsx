import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Add page numbers to a PDF",
  description: "Number the pages of a PDF, where and how you want. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
