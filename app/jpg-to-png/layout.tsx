import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/jpg-to-png");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/jpg-to-png">{children}</ToolPage>;
}
