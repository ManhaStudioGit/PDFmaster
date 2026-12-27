import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Watermark images",
  description: "Put text or a picture on top of your pictures. Free, and your pictures stay on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
