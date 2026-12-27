import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Resize images",
  description: "Change the size of pictures in pixels, percent or file size. Free, and your pictures stay on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
