import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/merge");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/merge">{children}</ToolPage>;
}
