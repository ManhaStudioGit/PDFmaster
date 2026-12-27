import { Children, isValidElement } from "react";
import SitePage from "./SitePage";

type SectionProps = { number: number; title: string; children: React.ReactNode };

const idOf = (number: number) => `section-${number}`;

export function LegalSection({ number, title, children }: SectionProps) {
  return (
    <section id={idOf(number)} aria-labelledby={`${idOf(number)}-title`} className="scroll-mt-6 border-t border-line pt-7">
      <h2 id={`${idOf(number)}-title`} className="font-heading text-[22px] font-bold leading-tight tracking-tight">{number}. {title}</h2>
      {children}
    </section>
  );
}

// The sections hold plain paragraphs and lists. This is how they look.
const TEXT = "text-base leading-relaxed [&_a]:font-medium [&_a]:text-accent [&_a]:underline [&_a]:underline-offset-2 [&_h3]:mt-5 [&_h3]:font-semibold [&_li]:mt-2 [&_li]:pl-1 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:marker:text-accent";

/** The children are `LegalSection`s, which also make up the list of contents. */
export default function LegalPage({ title, intro, updated, summary, children }: {
  title: string;
  intro: React.ReactNode;
  updated: string;
  summary: React.ReactNode;
  children: React.ReactNode;
}) {
  const sections = Children.toArray(children).filter((child) => isValidElement<SectionProps>(child)).map((child) => child.props);
  return (
    <SitePage title={title} intro={intro}>
      <div className="lg:grid lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-16">
        <nav aria-label="Contents" className="max-lg:hidden">
          <ol className="sticky top-6 border-l border-line">
            {sections.map(({ number, title }) => (
              <li key={number}>
                <a href={`#${idOf(number)}`} className="-ml-px flex min-h-9 items-center border-l-2 border-transparent py-1.5 pl-4 text-muted hover:border-brand hover:text-ink">{title}</a>
              </li>
            ))}
          </ol>
        </nav>
        <article className={`max-w-[70ch] ${TEXT}`}>
          <p className="mt-0! text-sm text-muted">Last updated: {updated}</p>
          <div className="mb-9 mt-4 rounded-2xl bg-tint p-5 lg:p-6 [&_h2]:font-heading [&_h2]:text-[19px] [&_h2]:font-bold [&_p]:mt-1.5">{summary}</div>
          <div className="space-y-9">{children}</div>
        </article>
      </div>
    </SitePage>
  );
}
