import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Extract pages from a PDF",
  description: "Save chosen pages of a PDF as one new file or as separate files. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
