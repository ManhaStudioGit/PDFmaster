import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Images to PDF",
  description: "Turn JPG and PNG pictures into one PDF. Free, and your pictures stay on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
