import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Unlock PDF",
  description: "Remove a password you know from a PDF. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
