import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/extract-pages");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/extract-pages">{children}</ToolPage>;
}
