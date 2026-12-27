import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Redact PDF",
  description: "Remove names, numbers and other private details from a PDF for good. Your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
