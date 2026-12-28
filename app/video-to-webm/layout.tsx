import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/video-to-webm");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/video-to-webm">{children}</ToolPage>;
}
