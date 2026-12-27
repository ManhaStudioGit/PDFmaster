import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Organize PDF",
  description: "Move, turn, copy and remove pages from one or more PDFs. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
