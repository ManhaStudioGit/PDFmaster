import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/split");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/split">{children}</ToolPage>;
}
