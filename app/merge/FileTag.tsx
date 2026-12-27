/** The number that tells the files apart. It is the place of the file in the new PDF. */
export default function FileTag({ number }: { number: number }) {
  return (
    <span className="grid h-5 min-w-5 flex-none place-items-center rounded-md bg-ink px-1 text-[13px] font-bold text-surface">
      {number}
    </span>
  );
}
