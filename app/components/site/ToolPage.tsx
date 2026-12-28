import type { Metadata } from "next";
import { GUIDES } from "../../lib/guides";
import { SEARCH_TEXTS } from "../../lib/searchTexts";
import { toolData } from "../../lib/structuredData";
import { findTool } from "../../lib/tools";
import { GuideProvider } from "../workspace/GuideSlot";
import Guide from "./Guide";
import StructuredData from "./StructuredData";

export const toolMetadata = (href: string): Metadata => SEARCH_TEXTS[href];

/** Goes around the page of a tool, with everything that is written for readers and search engines. */
export default function ToolPage({ href, children }: { href: string; children: React.ReactNode }) {
  const tool = findTool(href);
  const guide = GUIDES[href];
  return (
    <GuideProvider guide={guide && <Guide tool={tool} guide={guide} />}>
      <StructuredData data={toolData(tool)} />
      {children}
    </GuideProvider>
  );
}
