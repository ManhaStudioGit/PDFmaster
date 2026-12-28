import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/mute-video");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/mute-video">{children}</ToolPage>;
}
