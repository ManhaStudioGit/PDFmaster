import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/image-to-webp");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/image-to-webp">{children}</ToolPage>;
}
