export type PdfFileProblem = "locked" | "restricted" | "damaged" | "engine" | "empty";

const MESSAGES: Record<PdfFileProblem, string> = {
  locked: "This PDF is locked with a password. Save an unlocked copy in your PDF reader, then try again.",
  restricted: "This PDF is protected against changes. Save an unprotected copy in your PDF reader, then try again.",
  damaged: "This PDF is damaged or is not a real PDF, so it can't be opened. Try another copy of the file.",
  engine: "The PDF tools didn't finish loading. Check your connection, then reload the page.",
  empty: "This PDF has no pages.",
};

export class PdfFileError extends Error {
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
  return error instanceof PdfFileError ? error.message : fallback;
}

export const SAVE_FAILED = "The file couldn't be saved. It may be too large for this device, or use a PDF feature this tool can't handle. Your original is unchanged.";

export const NOT_A_PDF = "That file isn't a PDF. Choose one PDF file.";
