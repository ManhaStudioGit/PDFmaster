import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Remove metadata from images",
  description: "Take place, camera and other hidden details out of pictures without changing their quality. Free, and your pictures stay on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
