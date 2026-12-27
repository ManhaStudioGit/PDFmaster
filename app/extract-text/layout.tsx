import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Extract text",
  description: "Copy the words out of a PDF, Word or text file. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
