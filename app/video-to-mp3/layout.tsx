import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/video-to-mp3");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/video-to-mp3">{children}</ToolPage>;
}
