import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Watermark PDF",
  description: "Put words such as DRAFT across every page of a PDF. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
