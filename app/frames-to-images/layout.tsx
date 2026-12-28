import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/frames-to-images");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/frames-to-images">{children}</ToolPage>;
}
