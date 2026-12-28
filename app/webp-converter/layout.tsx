import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/webp-converter");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/webp-converter">{children}</ToolPage>;
}
