import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/compress-images");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/compress-images">{children}</ToolPage>;
}
