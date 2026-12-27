import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "PDF forms",
  description: "Fill in the fields of a PDF form and save it. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
