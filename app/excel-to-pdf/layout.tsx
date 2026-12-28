import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/excel-to-pdf");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/excel-to-pdf">{children}</ToolPage>;
}
