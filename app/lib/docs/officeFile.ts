/** Reads the parts of a Word, Excel or PowerPoint file, which is a ZIP full of XML. */
export async function openOfficeFile(file: File) {
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const pictures = new Map<string, Promise<string | null>>();

  const xml = async (path: string) => {
    const text = await zip.file(path)?.async("string");
    return text === undefined ? null : new DOMParser().parseFromString(text, "application/xml");
  };

  return {
    xml,
    has: (path: string) => zip.file(path) !== null,

    /** Where the ids in a part lead: files inside the ZIP, or web addresses. */
    async links(path: string) {
      const folder = path.slice(0, path.lastIndexOf("/") + 1);
      const list = await xml(`${folder}_rels/${path.slice(folder.length)}.rels`);
      return new Map(all(list, "Relationship").map((link) => {
        const target = link.getAttribute("Target") ?? "";
        const outside = link.getAttribute("TargetMode") === "External";
        return [link.getAttribute("Id")!, { type: link.getAttribute("Type")?.split("/").at(-1) ?? "", target: outside ? target : resolvePath(folder, target) }];
      }));
    },

    /** The picture as an address that holds the picture itself. Null for kinds a browser can't show. */
    picture(path: string) {
      const type = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", bmp: "image/bmp", webp: "image/webp", svg: "image/svg+xml" }[path.split(".").at(-1)!.toLowerCase()];
      const found = type ? zip.file(path) : null;
      if (!found) return Promise.resolve(null);
      const known = pictures.get(path) ?? found.async("base64").then((data) => `data:${type};base64,${data}`);
      pictures.set(path, known);
      return known;
    },
  };
}

export type OfficeFile = Awaited<ReturnType<typeof openOfficeFile>>;

function resolvePath(folder: string, target: string) {
  const parts = target.startsWith("/") ? [] : folder.split("/").filter(Boolean);
  for (const part of target.split("/")) {
    if (part === "..") parts.pop();
    else if (part && part !== ".") parts.push(part);
  }
  return parts.join("/");
}

/** Every element with this name below another, whatever its prefix. */
export const all = (parent: Document | Element | null | undefined, name: string): Element[] => (parent ? [...parent.getElementsByTagNameNS("*", name)] : []);
export const first = (parent: Document | Element | null | undefined, name: string) => parent?.getElementsByTagNameNS("*", name)[0] ?? null;
/** The direct child with this name. */
export const child = (parent: Element | null | undefined, name: string) => [...(parent?.children ?? [])].find((element) => element.localName === name) ?? null;
/** An attribute, whatever its prefix. */
export const attr = (element: Element | null | undefined, name: string) => [...(element?.attributes ?? [])].find((item) => item.localName === name)?.value ?? null;

/** Office measures in 914,400 parts of an inch. A browser has 96 pixels for each. */
export const EMU_PER_PIXEL = 9525;
