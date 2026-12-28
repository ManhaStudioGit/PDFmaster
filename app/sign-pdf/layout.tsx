import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/sign-pdf");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/sign-pdf">{children}</ToolPage>;
}
