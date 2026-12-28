import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/resize-video");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/resize-video">{children}</ToolPage>;
}
