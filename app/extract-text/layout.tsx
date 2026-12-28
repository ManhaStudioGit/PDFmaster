import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/extract-text");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/extract-text">{children}</ToolPage>;
}
