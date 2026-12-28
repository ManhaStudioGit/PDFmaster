import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/scan-to-pdf");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/scan-to-pdf">{children}</ToolPage>;
}
