"use client";

import { Camera, Calendar, Info, MapPin, Monitor, ShieldCheck, User } from "lucide-react";
import { useEffect, useState } from "react";
import ImageTool from "../components/workspace/ImageTool";
import { PanelTitle, Tip, Warning } from "../components/workspace/Workspace";
import { removeDetails, type Details } from "../lib/images/metadata.ts";
import { formatSize } from "../lib/pageOrder";
import { findTool } from "../lib/tools";
import type { Picture } from "../lib/useImages";

const STEPS = [
  { title: "Choose pictures", text: "Pick JPG, PNG or WebP files, or drop them on the page." },
  { title: "See what they tell", text: "Such as where and when a photo was taken." },
  { title: "Save clean copies", text: "The pictures look the same. Only the hidden details are gone." },
];
const QUESTIONS = [
  { title: "Are my pictures uploaded?", text: "No. The tool runs in your browser, so nobody sees the details, not even we." },
  { title: "Do they lose quality?", text: "No. The picture itself is copied as it is, down to the last pixel." },
  { title: "What stays?", text: "Which way up the photo is, and its color profile. Without those it would look wrong." },
];

const clean = async (file: File) => removeDetails(new Uint8Array(await file.arrayBuffer()));

function Found({ image }: { image: Picture }) {
  const [found, setFound] = useState<{ id: string; details: Details } | null>(null);
  useEffect(() => {
    let cancelled = false;
    clean(image.file)
      .then(({ details }) => { if (!cancelled) setFound({ id: image.id, details }); })
      .catch((error) => console.error(error));
    return () => { cancelled = true; };
  }, [image]);
  if (found?.id !== image.id) return <p className="text-muted">Reading the details</p>;

  const { place, camera, taken, program, author, size } = found.details;
  const rows = [
    { icon: MapPin, label: "Place", value: place && `${place[0].toFixed(5)}, ${place[1].toFixed(5)}` },
    { icon: Calendar, label: "Date", value: taken?.replace(/^(\d{4}):(\d\d):/, "$1-$2-") },
    { icon: Camera, label: "Camera", value: camera },
    { icon: Monitor, label: "Program", value: program },
    { icon: User, label: "Author", value: author },
  ].filter((row) => row.value);
  return (
    <>
      {place && <div className="mb-3"><Warning>This picture says where it was taken.</Warning></div>}
      <ul>
        {rows.map(({ icon: Icon, label, value }) => (
          <li key={label} className="flex gap-3 border-b border-line py-3">
            <Icon aria-hidden className="mt-0.5 size-5 flex-none text-accent" />
            <span className="min-w-0"><span className="block text-sm text-muted">{label}</span><span className="block font-semibold [overflow-wrap:anywhere]">{value}</span></span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-muted">
        {size === 0 ? "There are no hidden details in this picture." : rows.length ? `${formatSize(size)} of details will be taken out.` : `Nothing personal was recognized. ${formatSize(size)} of other details will be taken out.`}
      </p>
    </>
  );
}

export default function RemoveMetadataPage() {
  return (
    <ImageTool
      tool={findTool("/remove-metadata")} intro="See what your photos tell about you, and take it out." kinds="JPG, PNG or WebP" steps={STEPS} questions={QUESTIONS}
      next={["/compress-images", "/resize-images", "/redact-pdf", "/images-to-pdf"]} suffix="-clean"
      keyOf={() => ""}
      convert={async ({ file }) => new Blob((await clean(file)).parts as BlobPart[], { type: file.type })}
      note={<Tip icon={ShieldCheck}>What can be seen in a picture stays, such as faces, street signs and number plates.</Tip>}
      settings={(image) => (
        <>
          <div>
            <PanelTitle>Found in this picture</PanelTitle>
            <div className="mt-3"><Found image={image} /></div>
          </div>
          <Tip icon={Info}>The picture itself does not change and loses no quality.</Tip>
        </>
      )}
    />
  );
}
