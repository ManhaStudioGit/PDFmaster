import Link from "next/link";
import { CATEGORIES, categoryHref } from "../../lib/categories";
import { FACEBOOK_URL } from "../../lib/site";
import { findTool } from "../../lib/tools";
import Logo from "../ui/Logo";

const COLUMNS = [
  { title: "Tools", links: CATEGORIES.map(({ slug, name }) => ({ name: `${name} tools`, href: categoryHref(slug) })) },
  { title: "Popular", links: [{ name: "All tools", href: "/tools" }, ...["/merge", "/split", "/rotate", "/compress", "/sign-pdf", "/pdf-to-word", "/ocr-pdf"].map(findTool)] },
  { title: "Company", links: [{ name: "About", href: "/about" }, { name: "Pricing", href: "/pricing" }, { name: "Contact", href: "/contact" }, { name: "Privacy Policy", href: "/privacy" }, { name: "Terms of Service", href: "/terms" }] },
];

export default function SiteFooter() {
  return (
    <footer className="on-bar bg-bar-ink text-white">
      <div className="page-width flex flex-col gap-12 py-14 md:flex-row md:py-20 lg:gap-24 lg:py-24">
        <div className="flex-1">
          <Logo className="w-fit" />
          <p className="mt-4 text-bar-soft">All your tools. One platform.</p>
          <p className="mt-3 text-bar-soft">
            A product by <a href="https://manhastudio.com" className="inline-flex min-h-11 items-center font-semibold text-white underline underline-offset-2">Manha Studio</a>
          </p>
          <a href={FACEBOOK_URL} className="inline-flex min-h-11 items-center font-semibold text-white underline underline-offset-2">Follow us on Facebook</a>
        </div>
        <div className="grid grid-cols-2 gap-x-8 gap-y-10 md:flex lg:gap-x-20">
          {COLUMNS.map(({ title, links }) => (
            <div key={title}>
              <h2 className="font-semibold">{title}</h2>
              <ul className="mt-3">
                {links.map(({ name, href }) => (
                  <li key={href}>
                    <Link href={href} className="flex min-h-11 items-center text-bar-soft hover:text-white hover:underline lg:min-h-9">{name}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </footer>
  );
}
