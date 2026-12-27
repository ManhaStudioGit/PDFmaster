import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "PDF to Excel",
  description: "Move tables from a PDF into a spreadsheet. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
