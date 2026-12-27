import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Excel to PDF",
  description: "Turn an .xlsx or .csv file into a PDF. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
