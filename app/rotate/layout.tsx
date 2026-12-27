import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Rotate PDF",
  description: "Turn one page or all pages of a PDF and save it. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
