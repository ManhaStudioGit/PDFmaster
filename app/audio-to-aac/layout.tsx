import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/audio-to-aac");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/audio-to-aac">{children}</ToolPage>;
}
