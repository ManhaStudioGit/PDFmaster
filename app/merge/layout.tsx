import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Merge PDF",
  description: "Put several PDFs into one file, in the order you want. Free, and your files stay on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
