import type { Accept } from "react-dropzone";

const WORD = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

/** The kinds of files tools can open, written the way the file chooser wants them. */
export const FILE_KINDS = {
  pdf: { "application/pdf": [".pdf"] },
  /** Pictures that can be stored in a PDF as they are. */
  pictures: { "image/png": [".png"], "image/jpeg": [".jpg", ".jpeg"] },
  images: {
    "image/png": [".png"], "image/jpeg": [".jpg", ".jpeg"], "image/webp": [".webp"], "image/gif": [".gif"],
    "image/bmp": [".bmp"], "image/avif": [".avif"], "image/svg+xml": [".svg"],
  },
  photos: { "image/png": [".png"], "image/jpeg": [".jpg", ".jpeg"], "image/webp": [".webp"] },
  scans: { "application/pdf": [".pdf"], "image/png": [".png"], "image/jpeg": [".jpg", ".jpeg"], "image/webp": [".webp"], "image/bmp": [".bmp"] },
  jpg: { "image/jpeg": [".jpg", ".jpeg"] },
  png: { "image/png": [".png"] },
  svg: { "image/svg+xml": [".svg"] },
  word: { [WORD]: [".docx"] },
  excel: { "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"], "text/csv": [".csv"] },
  slides: { "application/vnd.openxmlformats-officedocument.presentationml.presentation": [".pptx"] },
  /** Browsers know no type for these, so the ending has to do. */
  drawings: { "image/vnd.dwg": [".dwg"], "image/vnd.dxf": [".dxf"] },
  web: { "text/html": [".html", ".htm"] },
  documents: {
    "application/pdf": [".pdf"], [WORD]: [".docx"], "text/plain": [".txt"], "text/markdown": [".md"], "text/html": [".html", ".htm"],
  },
  editableDocuments: { [WORD]: [".docx"], "text/plain": [".txt"], "text/markdown": [".md"], "text/html": [".html", ".htm"] },
  videos: {
    "video/mp4": [".mp4", ".m4v"], "video/quicktime": [".mov"], "video/webm": [".webm"], "video/x-matroska": [".mkv"], "video/mp2t": [".ts"],
  },
  sounds: {
    "audio/mpeg": [".mp3"], "audio/wav": [".wav"], "audio/mp4": [".m4a"], "audio/aac": [".aac"], "audio/flac": [".flac"], "audio/ogg": [".ogg", ".opus"], "audio/webm": [".weba"],
  },
} satisfies Record<string, Accept>;

/** Everything that at least one tool can open. */
export const ALL_KINDS = Object.values<Accept>(FILE_KINDS).reduce<Record<string, string[]>>((all, kinds) => {
  for (const [type, endings] of Object.entries(kinds)) all[type] = [...new Set([...all[type] ?? [], ...endings])];
  return all;
}, {});

export type FileKind = keyof typeof FILE_KINDS;

const extensionOf = (file: File) => /\.[^.]+$/.exec(file.name)?.[0].toLowerCase() ?? "";

/** Some systems don't know the type of a file, so its ending counts too. */
export function isKind(file: File, kind: FileKind) {
  return Object.entries<string[]>(FILE_KINDS[kind]).some(([type, endings]) => file.type === type || endings.includes(extensionOf(file)));
}
