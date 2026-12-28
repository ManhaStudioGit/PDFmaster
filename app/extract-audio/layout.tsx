import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/extract-audio");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/extract-audio">{children}</ToolPage>;
}
