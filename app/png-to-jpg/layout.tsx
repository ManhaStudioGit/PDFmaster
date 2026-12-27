import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "PNG to JPG",
  description: "Turn PNG pictures into JPG. Free, and your pictures stay on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
