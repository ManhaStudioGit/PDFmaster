import * as zip from "@zip.js/zip.js";

// Workers from this package don't load in Next.js.
zip.configure({ useWebWorkers: false });

/** Puts a file in a ZIP that is encrypted with AES-256. */
export async function lockInZip(file: File, password: string) {
  const writer = new zip.ZipWriter(new zip.BlobWriter("application/zip"), { password });
  await writer.add(file.name, new zip.BlobReader(file));
  return writer.close();
}

/** Gives the first file in the ZIP, as a PDF. Fails when the password is wrong. */
export async function openZip(file: File, password: string) {
  const reader = new zip.ZipReader(new zip.BlobReader(file));
  try {
    const entry = (await reader.getEntries()).find((item) => !item.directory);
    if (!entry || entry.directory) throw new Error("The ZIP is empty.");
    return await entry.getData(new zip.BlobWriter("application/pdf"), { password });
  } finally {
    await reader.close();
  }
}
