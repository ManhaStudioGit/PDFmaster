import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/crop-images");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/crop-images">{children}</ToolPage>;
}
