import ToolPage, { toolMetadata } from "../components/site/ToolPage";

export const metadata = toolMetadata("/video-to-gif");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage href="/video-to-gif">{children}</ToolPage>;
}
