import SiteFooter from "./SiteFooter";
import SiteHeader from "./SiteHeader";

/** A page about the site or the account: dark band with the title, content, footer. */
export default function SitePage({ title, intro, children }: {
  title: string;
  intro?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <div className="on-bar bg-bar-ink text-white">
        <div className="mx-auto max-w-[1296px] px-4 lg:px-6">
          <SiteHeader />
          <div className="pb-10 pt-7 lg:pb-16 lg:pt-12">
            <h1 className="max-w-[20ch] text-balance font-heading text-[36px] font-extrabold leading-[1.05] tracking-[-0.03em] lg:text-[52px]">{title}</h1>
            {intro && <p className="mt-3 max-w-[52ch] text-[17px] text-bar-soft lg:mt-4 lg:text-[19px]">{intro}</p>}
          </div>
        </div>
      </div>
      <div className="mx-auto w-full max-w-[1296px] flex-1 px-4 py-9 lg:px-6 lg:py-14">{children}</div>
      <SiteFooter />
    </div>
  );
}
