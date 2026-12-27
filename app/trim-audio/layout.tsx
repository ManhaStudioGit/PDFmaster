import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Trim audio",
  description: "Cut a recording and keep only the part you need. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
