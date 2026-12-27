import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Compare documents",
  description: "See which words changed between two documents. Free, and your files stay on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
