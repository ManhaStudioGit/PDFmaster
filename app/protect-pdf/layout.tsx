import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Protect PDF",
  description: "Lock a PDF in an encrypted ZIP file with a password. Your file and password stay on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
