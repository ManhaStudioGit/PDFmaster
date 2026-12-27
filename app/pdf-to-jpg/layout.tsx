import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "PDF to JPG",
  description: "Save the pages of a PDF as pictures. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
