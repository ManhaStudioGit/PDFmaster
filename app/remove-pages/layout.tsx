import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/remove-pages");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/remove-pages">{children}</ToolPage>;
}
