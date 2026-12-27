import SiteFooter from "./SiteFooter";
import SiteHeader from "./SiteHeader";

/** A page about the site or the account: title, content, footer. */
export default function SitePage({ title, intro, children }: {
  title: string;
  intro?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <div className="border-b border-line">
        <SiteHeader />
        <div className="page-width pb-8 pt-6 lg:pb-12 lg:pt-10">
          <h1 className="page-title max-w-[20ch]">{title}</h1>
          {intro && <p className="mt-2.5 max-w-[52ch] text-lg text-muted">{intro}</p>}
        </div>
      </div>
      <div className="page-width w-full flex-1 py-9 lg:py-14">{children}</div>
      <SiteFooter />
    </div>
  );
}
