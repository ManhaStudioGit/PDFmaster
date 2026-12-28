import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/word-to-pdf");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/word-to-pdf">{children}</ToolPage>;
}
