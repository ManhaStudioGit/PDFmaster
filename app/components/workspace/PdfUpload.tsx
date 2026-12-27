import UploadArea from "./UploadArea";
import { Workspace } from "./Workspace";
import type { Tool } from "../../lib/tools";
import type { OnePdf } from "../../lib/useOnePdf";

/** The first screen of a tool that works on one PDF. */
export default function PdfUpload({ tool, pdf, title, description }: { tool: Tool; pdf: OnePdf; title: string; description: string }) {
  return (
    <Workspace tool={tool}>
      <UploadArea title={title} description={description} opening={pdf.opening} errors={pdf.errors} onFiles={pdf.open} onCancel={pdf.close} />
    </Workspace>
  );
}
