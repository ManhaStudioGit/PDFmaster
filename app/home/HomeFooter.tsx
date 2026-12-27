import Link from "next/link";
import Logo from "../components/ui/Logo";
import { TOOL_GROUPS } from "../lib/tools";

const ABOUT = [
  { name: "Privacy", href: "/privacy" },
  { name: "Terms", href: "/terms" },
  { name: "Contact", href: "/contact" },
];

export default function HomeFooter() {
  const columns = [
    ...TOOL_GROUPS.map(({ title, tools }) => ({ title, links: tools })),
    { title: "About", links: ABOUT },
  ];
  return (
    <footer className="on-bar bg-bar-ink text-white">
      <div className="mx-auto flex max-w-[1296px] flex-col gap-8 px-4 py-9 lg:flex-row lg:gap-16 lg:px-6 lg:py-11">
        <div className="flex-1">
          <Logo onDark />
          <p className="mt-2 text-bar-soft">PDF tools that run in your browser.</p>
        </div>
        <div className="grid grid-cols-2 gap-x-10 gap-y-7 sm:grid-cols-3 lg:flex">
          {columns.map(({ title, links }) => (
            <div key={title}>
              <h2 className="font-semibold">{title}</h2>
              <ul className="mt-1.5">
                {links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="flex min-h-9 items-center text-bar-soft hover:text-white hover:underline max-lg:min-h-11">{link.name}</Link>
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
