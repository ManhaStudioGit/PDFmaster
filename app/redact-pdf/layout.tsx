import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/redact-pdf");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/redact-pdf">{children}</ToolPage>;
}
