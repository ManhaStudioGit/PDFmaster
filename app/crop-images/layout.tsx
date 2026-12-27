import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Crop images",
  description: "Cut away the edges of pictures. Free, and your pictures stay on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
