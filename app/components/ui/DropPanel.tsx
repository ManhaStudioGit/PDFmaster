/** The plum panel that files are dropped on. */
export default function DropPanel({ active, className = "", children }: { active: boolean; className?: string; children: React.ReactNode }) {
  return (
    <div className="on-bar rounded-[20px] bg-bar p-2.5 text-white lg:p-3">
      <div className={`rounded-xl border-2 ${active ? "border-solid border-bar-brand" : "border-dashed border-bar-line"} ${className}`}>{children}</div>
    </div>
  );
}
