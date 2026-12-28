import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/document-ocr");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/document-ocr">{children}</ToolPage>;
}
