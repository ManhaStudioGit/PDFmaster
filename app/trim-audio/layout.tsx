import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/trim-audio");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/trim-audio">{children}</ToolPage>;
}
