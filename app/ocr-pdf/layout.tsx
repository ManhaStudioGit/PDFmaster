import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/ocr-pdf");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/ocr-pdf">{children}</ToolPage>;
}
