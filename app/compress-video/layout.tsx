import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/compress-video");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/compress-video">{children}</ToolPage>;
}
