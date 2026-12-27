import type { Block } from "../lib/wordFile";

const STYLES = {
  title: "mb-[.5em] text-[1.45em] font-semibold leading-tight",
  heading: "mb-[.4em] mt-[.7em] text-[1.18em] font-semibold leading-tight first:mt-0",
  plain: "mb-[.55em]",
  bullet: "relative mb-[.4em] pl-[2.2em] before:absolute before:left-[1.1em] before:content-['•']",
};

/** Roughly how the page will look in Word. `scale` is pixels on screen for each point. */
export default function WordPreview({ blocks, width, height, scale }: {
  /** Undefined while the page is being read. */
  blocks?: Block[];
  width: number;
  height: number;
  scale: number;
}) {
  const margin = width * 0.12;
  return (
    <div
      role="region" aria-label="Preview of the Word file" tabIndex={0}
      className="overflow-y-auto break-words bg-white text-[#262626] shadow-card [scrollbar-width:thin]"
      style={{ width: width * scale, height: height * scale, padding: margin * scale, fontSize: 11 * scale, lineHeight: 1.35, fontFamily: "Calibri, Carlito, Arial, sans-serif" }}
    >
      {!blocks && <p role="status">Reading the page</p>}
      {blocks?.length === 0 && <p>Nothing to move from this page.</p>}
      {blocks?.map((block, index) => (block.kind === "picture"
        // eslint-disable-next-line @next/next/no-img-element -- a local picture, not a web image
        ? <img key={index} src={block.url} alt="Picture from the page" className="mb-[.55em] max-w-full" style={{ width: block.width * scale }} />
        : <p key={index} className={STYLES[block.style]}>{block.text}</p>))}
    </div>
  );
}
