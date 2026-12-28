import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/pdf-to-markdown");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/pdf-to-markdown">{children}</ToolPage>;
}
