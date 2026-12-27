import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Remove background",
  description: "Make a plain background transparent. Free, and your pictures stay on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
