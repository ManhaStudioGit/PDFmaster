import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/powerpoint-to-pdf");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/powerpoint-to-pdf">{children}</ToolPage>;
}
