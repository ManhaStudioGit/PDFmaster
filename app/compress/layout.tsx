import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/compress");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/compress">{children}</ToolPage>;
}
