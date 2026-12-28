import { FILE_KINDS } from "../../lib/fileKinds";
import { GUIDES_UPDATED, type ToolGuide } from "../../lib/guides";
import type { Tool } from "../../lib/tools";

const endings = (tool: Tool) => Object.values<string[]>(FILE_KINDS[tool.opens ?? "pdf"]).flat().map((ending) => ending.slice(1).toUpperCase());

/** Facts and advice about one tool, below its questions. */
export default function Guide({ tool, guide }: { tool: Tool; guide: ToolGuide }) {
  const facts = [
    { name: "Price", value: tool.limited ? "Free for 25 files, or 50 with a free account" : "Free, without a limit on files" },
    { name: "Account", value: "Not needed" },
    { name: "Opens", value: endings(tool).join(", ") },
    { name: "Saves", value: guide.saves },
    { name: "Your file", value: "Stays on your device" },
  ];
  return (
    <section aria-labelledby="guide" className="page-width grid gap-12 pt-16 lg:grid-cols-[330px_minmax(0,1fr)] lg:gap-24 lg:pt-28">
      <div>
        <h2 id="guide" className="font-display text-[28px] font-semibold leading-tight tracking-tight">{guide.title}</h2>
        <dl className="mt-8">
          {facts.map(({ name, value }) => (
            <div key={name} className="border-t border-line py-3.5">
              <dt className="text-sm text-muted">{name}</dt>
              <dd className="mt-0.5 font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="border-t border-line pt-3.5 text-sm text-muted">Updated <time dateTime={GUIDES_UPDATED.date}>{GUIDES_UPDATED.words}</time></p>
      </div>
      <div className="max-w-[68ch] space-y-10 text-[17px] leading-relaxed [&_a]:font-medium [&_a]:text-accent [&_a]:underline [&_a]:underline-offset-2">
        {guide.parts.map(({ title, text }) => (
          <div key={title}>
            <h3 className="font-heading text-xl font-bold leading-tight tracking-tight">{title}</h3>
            <p className="mt-3 text-muted">{text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
