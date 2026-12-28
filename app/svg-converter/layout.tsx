import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/svg-converter");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/svg-converter">{children}</ToolPage>;
}
