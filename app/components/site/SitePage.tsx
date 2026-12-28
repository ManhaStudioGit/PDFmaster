import SiteFooter from "./SiteFooter";
import SiteHeader from "./SiteHeader";

/** A page about the site or the account: title, content, footer. */
export default function SitePage({ title, intro, lang, children }: {
  title: string;
  intro?: React.ReactNode;
  /** When the page is not in English. */
  lang?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <div className="border-b border-line">
        <div lang={lang} className="page-width pb-12 pt-10 lg:pb-20 lg:pt-20">
          <h1 className="page-title max-w-[20ch]">{title}</h1>
          {intro && <p className="mt-4 max-w-[52ch] text-lg text-muted">{intro}</p>}
        </div>
      </div>
      <div lang={lang} className="page-width w-full flex-1 py-14 lg:py-24">{children}</div>
      <SiteFooter />
    </div>
  );
}
