import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/audio-to-mp3");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/audio-to-mp3">{children}</ToolPage>;
}
