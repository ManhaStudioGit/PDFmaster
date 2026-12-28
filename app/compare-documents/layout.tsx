import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/compare-documents");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/compare-documents">{children}</ToolPage>;
}
