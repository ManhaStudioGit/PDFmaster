export type PdfFileProblem = "locked" | "restricted" | "damaged" | "engine" | "empty" | "noText";

const MESSAGES: Record<PdfFileProblem, string> = {
  locked: "This PDF is locked with a password. Remove it with Unlock PDF first, then choose the new file.",
  restricted: "This PDF is protected against changes. Remove the protection with Unlock PDF first, then choose the new file.",
  damaged: "This PDF is damaged or is not a real PDF, so it can't be opened. Try another copy of the file.",
  engine: "The PDF tools didn't finish loading. Check your connection, then reload the page.",
  empty: "This PDF has no pages.",
  noText: "No text was found on these pages. They look like scans. Make them readable with OCR PDF first, then try again.",
};

/** An error whose message is written for the person. */
export class ReadableError extends Error {}

export class PdfFileError extends ReadableError {
  readonly problem: PdfFileProblem;

  constructor(problem: PdfFileProblem, options?: ErrorOptions) {
    super(MESSAGES[problem], options);
    this.name = "PdfFileError";
    this.problem = problem;
  }
}

/** The message to show, with `fallback` for anything we did not expect. */
export function describeError(error: unknown, fallback: string) {
  console.error(error);
  return error instanceof ReadableError ? error.message : fallback;
}

export const SAVE_FAILED = "The file couldn't be saved. It may be too large for this device, or use a PDF feature this tool can't handle. Your original is unchanged.";
