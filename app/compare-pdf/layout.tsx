import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/compare-pdf");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/compare-pdf">{children}</ToolPage>;
}
