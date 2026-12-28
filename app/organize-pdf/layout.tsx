import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/organize-pdf");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/organize-pdf">{children}</ToolPage>;
}
