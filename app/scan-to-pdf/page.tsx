"use client";

import { Info, Maximize, RotateCw, ScanSearch } from "lucide-react";
import { useState } from "react";
import Button from "../components/ui/Button";
import { Choices } from "../components/ui/Controls";
import CornerFrame from "../components/workspace/CornerFrame";
import ImageTool from "../components/workspace/ImageTool";
import { PanelTitle, Tip } from "../components/workspace/Workspace";
import { pixelsOf } from "../lib/findContent";
import { drawImage, encodePicture, newCanvas, openImage } from "../lib/images/picture.ts";
import type { ImagePageOptions } from "../lib/pdf/images.ts";
import { picturesToPdf } from "../lib/pdf/pictures.ts";
import { FULL, cleanPaper, findPaper, flatSize, insideOf, straighten, type Corners, type Look } from "../lib/scan/paper.ts";
import { findTool } from "../lib/tools";
import { useHistory } from "../lib/useHistory";
import type { Picture } from "../lib/useImages";

const STEPS = [
  { title: "Take photos", text: "Use the camera of your phone, or choose photos you have." },
  { title: "Check the corners", text: "The paper is found by itself. Drag a corner if it is off." },
  { title: "Save", text: "You get one PDF with a clean page for each photo." },
];
const QUESTIONS = [
  { title: "Are my photos uploaded?", text: "No. The tool runs in your browser, so the photos stay on your device." },
  { title: "How do I get a good scan?", text: "Lay the paper on something darker, in even light, and hold the phone right above it." },
  { title: "Can I search the text?", text: "Not yet, because a scan is a picture. Run OCR PDF on the new file to make it searchable." },
];
const LOOKS: { value: Look; label: string; hint: string }[] = [
  { value: "clean", label: "Clean paper", hint: "White paper, colors stay" },
  { value: "gray", label: "Gray", hint: "White paper, no colors" },
  { value: "ink", label: "Black and white", hint: "Like a fax, for plain text" },
  { value: "photo", label: "As photographed", hint: "Only straightened" },
];
/** The long side of a sheet divided by the short one. */
const PAPER = { a4: 297 / 210, letter: 11 / 8.5, fit: undefined };
/** Changes to one photo. Without corners, the ones that were found are used. */
type Edit = { corners?: Corners; turn: number };
const NONE: Edit = { turn: 0 };
/** Photos have more pixels than a page needs. */
const LONGEST = 3000;

export default function ScanPage() {
  const history = useHistory<Record<string, Edit>>({});
  const [found, setFound] = useState<Record<string, Corners>>({});
  const [draft, setDraft] = useState<Corners | null>(null);
  const [look, setLook] = useState<Look>("clean");
  const [pageSize, setPageSize] = useState<ImagePageOptions["pageSize"]>("a4");
  const editOf = (image: Picture) => history.value[image.id] ?? NONE;
  const change = (image: Picture, edit: Partial<Edit>) => {
    setDraft(null);
    history.change((prev) => ({ ...prev, [image.id]: { ...NONE, ...prev[image.id], ...edit } }));
  };

  const scan = async (image: Picture) => {
    const { corners, turn } = editOf(image);
    const paper = corners ?? found[image.id] ?? insideOf(findPaper(await pixelsOf(image.thumbnail)));
    if (!found[image.id]) setFound((prev) => ({ ...prev, [image.id]: paper }));
    const scale = Math.min(1, LONGEST / Math.max(image.width, image.height));
    const size = { width: Math.round(image.width * scale), height: Math.round(image.height * scale) };
    const photo = drawImage(await openImage(image.file), { size, background: "#ffffff" });
    const flat = straighten(photo.getContext("2d")!.getImageData(0, 0, size.width, size.height), paper, flatSize(paper, size, PAPER[pageSize]));
    cleanPaper(flat, look);
    const page = newCanvas(flat.width, flat.height);
    page.context.putImageData(new ImageData(flat.data as Uint8ClampedArray<ArrayBuffer>, flat.width), 0, 0);
    if (turn === 0) return encodePicture(page.canvas, "image/jpeg", 0.85);
    const sideways = turn % 180 !== 0;
    const { canvas, context } = newCanvas(sideways ? flat.height : flat.width, sideways ? flat.width : flat.height);
    context.translate(canvas.width / 2, canvas.height / 2);
    context.rotate((turn * Math.PI) / 180);
    context.drawImage(page.canvas, -flat.width / 2, -flat.height / 2);
    return encodePicture(canvas, "image/jpeg", 0.85);
  };

  return (
    <ImageTool
      tool={findTool("/scan-to-pdf")} intro="Turn photos of paper into clean PDF pages." kinds="JPG or PNG" steps={STEPS} questions={QUESTIONS}
      next={["/images-to-pdf", "/compress", "/merge", "/sign-pdf"]} suffix="-scan" history={history} camera
      compare={{ original: "Photo", new: "Page" }}
      combine={{
        kind: "PDF", ending: ".pdf",
        make: (files) => picturesToPdf(files.map((file) => ({ name: file.name, bytes: async () => new Uint8Array(await file.arrayBuffer()) })), { pageSize, orientation: "portrait", margin: 0 }),
      }}
      keyOf={(image) => JSON.stringify([editOf(image), look, pageSize])} convert={scan}
      onClose={() => { history.reset({}); setFound({}); setDraft(null); }}
      overlay={(image) => (
        <CornerFrame corners={draft ?? editOf(image).corners ?? found[image.id] ?? FULL} onChange={setDraft} onDone={(corners) => change(image, { corners })} />
      )}
      settings={(image, { images }) => (
        <>
          <div className="flex flex-col gap-3">
            <PanelTitle>This photo</PanelTitle>
            <Button icon={ScanSearch} disabled={!editOf(image).corners} onClick={() => change(image, { corners: undefined })}>Find the paper again</Button>
            <Button icon={Maximize} onClick={() => change(image, { corners: FULL })}>Use the whole photo</Button>
            <Button icon={RotateCw} onClick={() => change(image, { turn: (editOf(image).turn + 90) % 360 })}>Turn the page right</Button>
          </div>
          <div>
            <PanelTitle>{images.length > 1 ? "All pages" : "Look"}</PanelTitle>
            <div className="mt-3"><Choices label="Look" hideLabel value={look} onChange={setLook} options={LOOKS} /></div>
          </div>
          <Choices
            label="Page size" columns={3} value={pageSize} onChange={setPageSize}
            options={[{ value: "a4", label: "A4" }, { value: "letter", label: "US Letter" }, { value: "fit", label: "Paper" }]}
          />
          <Tip icon={Info}>Put the four dots on the corners of the paper.</Tip>
        </>
      )}
    />
  );
}
