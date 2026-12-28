import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/watermark-images");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/watermark-images">{children}</ToolPage>;
}
