import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/convert-documents");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/convert-documents">{children}</ToolPage>;
}
