import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Video to MP4",
  description: "Turn WebM, MOV and MKV videos into MP4. Free, and your file stays on your device.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
