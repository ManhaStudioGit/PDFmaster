import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Compress images",
  description: "Make JPG, PNG and WebP pictures smaller. Free, and your pictures stay on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
