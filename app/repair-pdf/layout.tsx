import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/repair-pdf");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/repair-pdf">{children}</ToolPage>;
}
