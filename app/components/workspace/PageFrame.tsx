import type { PagePreview } from "../../lib/pdfjs";

const A4 = 1 / Math.SQRT2;

type PageFrameProps = {
  /** Page size before turning. Unknown while the page is still loading. */
  size?: { width: number; height: number };
  rotation?: number;
  className?: string;
  children?: React.ReactNode;
};

/** The shape of a page as it looks after turning. It fills the width it is given. */
export function PageFrame({ size, rotation = 0, className = "", children }: PageFrameProps) {
  const ratio = size ? size.width / size.height : A4;
  const sideways = rotation % 180 !== 0;
  return (
    <span
      className={`relative block w-full overflow-hidden rounded-[3px] bg-white ${className}`}
      style={{ aspectRatio: sideways ? 1 / ratio : ratio }}
    >
      <span
        className="absolute left-1/2 top-1/2 block [&>*]:block [&>*]:size-full"
        style={{
          width: sideways ? `${ratio * 100}%` : "100%",
          height: sideways ? `${100 / ratio}%` : "100%",
          transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
        }}
      >
        {children}
      </span>
    </span>
  );
}

export function PagePicture({ preview, size = preview, ...props }: { preview?: PagePreview } & Omit<PageFrameProps, "children">) {
  return (
    <PageFrame size={size} {...props}>
      {preview?.url
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={preview.url} alt="" draggable={false} />
        : <span className="animate-pulse bg-[#dfe6e5]" />}
    </PageFrame>
  );
}

/** Fits a page of any shape into a box as tall as a normal upright page, so grids stay even. */
export function PageSlot({ preview, rotation = 0, children, className = "" }: {
  preview?: PagePreview;
  rotation?: number;
  className?: string;
  children?: React.ReactNode;
}) {
  const ratio = preview ? preview.width / preview.height : A4;
  const shown = rotation % 180 ? 1 / ratio : ratio;
  return (
    <span className="grid w-full place-items-center" style={{ aspectRatio: A4 }}>
      <span className="relative block" style={{ width: `${Math.min(1, shown / A4) * 100}%` }}>
        <PagePicture preview={preview} rotation={rotation} className={className} />
        {children}
      </span>
    </span>
  );
}

/** The turned corner that marks a chosen page. */
export function SelectedCorner({ className = "size-[34%] max-h-12 max-w-12" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 34 34" className={`absolute right-0 top-0 ${className}`}>
      <path d="M0 0H34V34Z" fill="var(--ui-brand)" />
      <path d="M17.5 10.5l4 4 7.5-8" fill="none" stroke="var(--ui-on-brand)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
