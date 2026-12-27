import ToolStart, { type ToolStartProps } from "./ToolStart";
import type { OnePdf } from "../../lib/useOnePdf";

/** The page of a tool that works on one PDF, before that is open. */
export default function PdfStart({ pdf, description, ...props }: Omit<ToolStartProps, "upload"> & {
  pdf: OnePdf;
  /** What happens after choosing the file. */
  description: string;
}) {
  return (
    <ToolStart
      {...props}
      upload={{ title: "Drop your PDF here", description, opening: pdf.opening, errors: pdf.errors, onFiles: pdf.open, onCancel: pdf.close }}
    />
  );
}
