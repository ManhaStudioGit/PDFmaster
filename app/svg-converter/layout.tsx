import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "SVG converter",
  description: "Turn SVG drawings into PNG, JPG or WebP in any size. Free, and your pictures stay on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
