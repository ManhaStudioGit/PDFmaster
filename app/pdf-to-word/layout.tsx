import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "PDF to Word",
  description: "Move the text and pictures of a PDF into a Word file you can edit. Your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
