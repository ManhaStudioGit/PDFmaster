import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign PDF",
  description: "Draw, type or add a picture of your signature and place it on a PDF. Your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
