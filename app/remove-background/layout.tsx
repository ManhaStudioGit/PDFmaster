import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/remove-background");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/remove-background">{children}</ToolPage>;
}
