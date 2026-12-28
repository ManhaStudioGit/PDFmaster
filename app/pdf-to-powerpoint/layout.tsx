import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/pdf-to-powerpoint");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/pdf-to-powerpoint">{children}</ToolPage>;
}
