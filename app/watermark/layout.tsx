import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/watermark");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/watermark">{children}</ToolPage>;
}
