import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/unlock-pdf");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/unlock-pdf">{children}</ToolPage>;
}
