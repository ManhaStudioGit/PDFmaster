import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "WebP converter",
  description: "Turn pictures into WebP, or WebP into JPG and PNG. Free, and your pictures stay on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
