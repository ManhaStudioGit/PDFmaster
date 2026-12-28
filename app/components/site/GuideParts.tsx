import type { GuidePart } from "../../lib/guides";

/** Short answers side by side, below a list of tools. */
export default function GuideParts({ title, parts }: { title: string; parts: GuidePart[] }) {
  return (
    <section aria-labelledby="guide" className="bg-canvas">
      <div className="page-width py-16 lg:py-28">
        <h2 id="guide" className="section-title">{title}</h2>
        <div className="mt-10 grid gap-10 md:grid-cols-2 lg:mt-14 lg:gap-x-20 lg:gap-y-14 [&_a]:font-medium [&_a]:text-accent [&_a]:underline [&_a]:underline-offset-2">
          {parts.map(({ title, text }) => (
            <div key={title}>
              <h3 className="font-heading text-xl font-bold leading-tight tracking-tight">{title}</h3>
              <p className="mt-3 max-w-[60ch] text-[17px] leading-relaxed text-muted">{text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
