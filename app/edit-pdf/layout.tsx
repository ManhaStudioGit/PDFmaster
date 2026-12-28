import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/edit-pdf");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/edit-pdf">{children}</ToolPage>;
}
