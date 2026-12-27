/** Gives the PDF a password that every PDF reader asks for. The content is encrypted with AES-256. */
export async function lockPdf(file: File, password: string) {
  const { PDFDocument } = await import("@cantoo/pdf-lib");
  const doc = await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false });
  await doc.encrypt({ userPassword: password, ownerPassword: password, permissions: { printing: "highResolution", modifying: true, copying: true, annotating: true, fillingForms: true, contentAccessibility: true, documentAssembly: true } });
  return doc.save();
}

export class WrongPasswordError extends Error {}
export class NotLockedError extends Error {}

/** Saves a copy without the password. It must be typed: this never guesses one. */
export async function unlockPdf(file: File, password: string) {
  const { PDFDocument } = await import("@cantoo/pdf-lib");
  const bytes = await file.arrayBuffer();
  const locked = await PDFDocument.load(bytes, { updateMetadata: false }).then(() => false, (error: Error) => {
    if (/encrypted/i.test(error.message)) return true;
    throw error;
  });
  if (!locked) throw new NotLockedError();
  try {
    return await (await PDFDocument.load(bytes, { password, updateMetadata: false })).save();
  } catch (error) {
    if (/password/i.test((error as Error).message)) throw new WrongPasswordError(undefined, { cause: error });
    throw error;
  }
}
