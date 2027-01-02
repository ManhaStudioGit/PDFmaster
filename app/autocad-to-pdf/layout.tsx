import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/autocad-to-pdf");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/autocad-to-pdf">{children}</ToolPage>;
}
