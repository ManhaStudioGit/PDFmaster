import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "JPG to PNG",
  description: "Turn JPG pictures into PNG. Free, and your pictures stay on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
