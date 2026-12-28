import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/audio-to-wav");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/audio-to-wav">{children}</ToolPage>;
}
