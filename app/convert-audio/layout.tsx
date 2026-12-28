import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/convert-audio");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/convert-audio">{children}</ToolPage>;
}
