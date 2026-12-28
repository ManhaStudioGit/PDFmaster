import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/rotate-video");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/rotate-video">{children}</ToolPage>;
}
