import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/trim-video");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/trim-video">{children}</ToolPage>;
}
