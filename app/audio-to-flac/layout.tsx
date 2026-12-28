import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/audio-to-flac");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/audio-to-flac">{children}</ToolPage>;
}
