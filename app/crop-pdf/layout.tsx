import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Crop PDF",
  description: "Cut away the edges of PDF pages. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
