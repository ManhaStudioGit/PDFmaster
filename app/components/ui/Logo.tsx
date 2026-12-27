import Link from "next/link";

export default function Logo({ onDark = false }: { onDark?: boolean }) {
  return (
    <Link href="/" className="flex min-h-11 items-center gap-2.5 rounded font-heading text-[19px] font-bold tracking-tight">
      <svg aria-hidden="true" width="22" height="26" viewBox="0 0 22 26">
        <path d="M0 2a2 2 0 0 1 2-2H13L22 9V24a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2Z" fill={onDark ? "#62d2c8" : "var(--ui-brand)"} />
        <path d="M13 0V7a2 2 0 0 0 2 2H22Z" fill={onDark ? "#ff9b73" : "var(--ui-mark)"} />
      </svg>
      PDFMaster
    </Link>
  );
}
