import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/images-to-pdf");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/images-to-pdf">{children}</ToolPage>;
}
