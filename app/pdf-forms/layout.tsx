import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/pdf-forms");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/pdf-forms">{children}</ToolPage>;
}
