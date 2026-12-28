import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/remove-metadata");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/remove-metadata">{children}</ToolPage>;
}
