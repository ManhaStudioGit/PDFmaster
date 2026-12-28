import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/protect-pdf");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/protect-pdf">{children}</ToolPage>;
}
