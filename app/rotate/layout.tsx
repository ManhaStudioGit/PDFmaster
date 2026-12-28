import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/rotate");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/rotate">{children}</ToolPage>;
}
