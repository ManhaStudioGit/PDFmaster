/** Puts files in one ZIP. Files with the same name get a number, so none is lost. */
export async function zipFiles(files: { name: string; data: Uint8Array | Blob | string }[]) {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  const taken = new Set<string>();
  for (const { name, data } of files) {
    let free = name;
    for (let number = 2; taken.has(free.toLowerCase()); number++) free = name.replace(/(\.[^.]*)?$/, `-${number}$1`);
    taken.add(free.toLowerCase());
    zip.file(free, data);
  }
  return zip.generateAsync({ type: "blob" });
}
