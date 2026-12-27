import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Edit PDF",
  description: "Add text, pictures, shapes and drawings to a PDF, and change its pages. Your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
