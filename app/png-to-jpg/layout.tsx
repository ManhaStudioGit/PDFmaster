import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/png-to-jpg");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/png-to-jpg">{children}</ToolPage>;
}
