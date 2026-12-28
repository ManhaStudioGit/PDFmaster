import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/merge-audio");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/merge-audio">{children}</ToolPage>;
}
