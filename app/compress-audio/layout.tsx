import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Compress audio",
  description: "Make recordings and music smaller. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
