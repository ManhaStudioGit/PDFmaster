import Link from "next/link";
import type { CategorySlug } from "./categories";
import type { GuidePart } from "./guides";
import { findTool } from "./tools";

const to = (href: string) => <Link href={href}>{findTool(href).name}</Link>;

export const CATEGORY_TEXTS: Record<CategorySlug, { title: (ready: number) => string; description: string; guide?: { title: string; parts: GuidePart[] } }> = {
  pdf: {
    title: (ready) => `${ready} Free PDF Tools, No Upload`,
    description: "Merge, split, compress, sign, edit, lock and convert PDF files in your browser. Free to start, no sign-up, and your files are not uploaded.",
    guide: {
      title: "Which PDF tool do I need?",
      parts: [
        { title: "Make a PDF small enough to email", text: <>{to("/compress")} makes photos and scans lighter. If that is not enough, send part of it with {to("/split")}.</> },
        { title: "Change what is in a PDF", text: <>{to("/edit-pdf")} adds text and pictures. To rewrite whole paragraphs, turn it into a Word file with {to("/pdf-to-word")}.</> },
        { title: "Hide private details", text: <>{to("/redact-pdf")} deletes them for good. {to("/protect-pdf")} locks the whole file with a password.</> },
        { title: "Search in a scan", text: <>{to("/ocr-pdf")} makes the text in scanned pages searchable, in English and Bangla.</> },
      ],
    },
  },
  image: {
    title: (ready) => `${ready} Free Image Tools, No Upload`,
    description: "Compress, resize, crop and convert JPG, PNG, WebP and SVG pictures, many at once. Free, no sign-up, and your pictures are not uploaded.",
    guide: {
      title: "Which picture format is right?",
      parts: [
        { title: "JPG for photos", text: <>Small files that open everywhere. It has no see-through places. Use {to("/png-to-jpg")} to make one.</> },
        { title: "PNG for logos and screenshots", text: <>Sharp edges and see-through places, but large files for photos. Use {to("/jpg-to-png")} when a program asks for PNG.</> },
        { title: "WebP for websites", text: <>Looks the same in a smaller file, and all browsers show it. Use {to("/image-to-webp")} to make one, or {to("/webp-converter")} to change it back.</> },
        { title: "Before you post a photo", text: <>Photos can say where they were taken. {to("/remove-metadata")} takes that out.</> },
      ],
    },
  },
  video: {
    title: (ready) => `${ready} Free Video Tools, No Upload`,
    description: "Trim, compress, rotate and convert MP4, MOV, WebM and MKV videos in your browser. Free, no sign-up, and no waiting for an upload.",
    guide: {
      title: "Common video problems",
      parts: [
        { title: "Too large to send", text: <>Cut it with {to("/trim-video")}, then use {to("/compress-video")} at 720p.</> },
        { title: "It doesn't play", text: <>{to("/video-to-mp4")} turns MOV, WebM and MKV into a file that plays almost everywhere.</> },
        { title: "It lies on its side", text: <>{to("/rotate-video")} turns it the right way up, normally without losing quality.</> },
        { title: "You only need the sound", text: <>{to("/video-to-mp3")} saves it as an MP3.</> },
      ],
    },
  },
  audio: {
    title: (ready) => `${ready} Free Audio Tools, No Upload`,
    description: "Convert, trim, join and compress MP3, WAV, AAC, FLAC and OGG files in your browser. Free, no sign-up, and nothing is uploaded.",
    guide: {
      title: "Which sound format is right?",
      parts: [
        { title: "MP3 plays everywhere", text: <>The safe choice for sending. 192 kbps is good for music, 96 kbps for talking. Use {to("/audio-to-mp3")}.</> },
        { title: "AAC for phones", text: <>Sounds a little better than MP3 at the same size. The files end in .m4a. Use {to("/audio-to-aac")}.</> },
        { title: "WAV for editing", text: <>Every program opens it, but one minute of stereo takes about 10 MB. Use {to("/audio-to-wav")}.</> },
        { title: "FLAC for keeping", text: <>The same quality as WAV in about half the space. Use {to("/audio-to-flac")}.</> },
      ],
    },
  },
  document: {
    title: (ready) => `${ready} Free Document Tools, No Upload`,
    description: "Convert Word, text and AutoCAD files, read text in photos and compare two versions. Free, no sign-up, and nothing is uploaded.",
    guide: {
      title: "Which document tool do I need?",
      parts: [
        { title: "Get the words out of a file", text: <>{to("/extract-text")} works for PDF and Word files. For photos and scans, use {to("/document-ocr")}.</> },
        { title: "See what somebody changed", text: <>{to("/compare-documents")} marks every new and removed word, even between a Word file and a PDF.</> },
        { title: "Open a drawing without AutoCAD", text: <>{to("/autocad-to-pdf")} shows DWG and DXF files and saves them as PDF or JPG.</> },
        { title: "Change the kind of file", text: <>{to("/convert-documents")} moves text between Word, Markdown, web pages and plain text. To make a PDF, use {to("/word-to-pdf")}.</> },
      ],
    },
  },
  ai: { title: () => "AI Tools, Coming Soon", description: "Summaries, translations and answers about your documents are planned for ManhaTools. They will ask you before they send anything." },
};
