import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/html-to-pdf");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/html-to-pdf">{children}</ToolPage>;
}
