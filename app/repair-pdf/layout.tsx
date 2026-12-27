import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Repair PDF",
  description: "Try to open a broken PDF and save what can be read as a new file. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
