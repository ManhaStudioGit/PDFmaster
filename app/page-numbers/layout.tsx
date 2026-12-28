import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/page-numbers");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/page-numbers">{children}</ToolPage>;
}
