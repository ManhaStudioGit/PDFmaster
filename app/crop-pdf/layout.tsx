import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/crop-pdf");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/crop-pdf">{children}</ToolPage>;
}
