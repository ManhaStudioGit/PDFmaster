import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/resize-images");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/resize-images">{children}</ToolPage>;
}
