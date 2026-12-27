import Link from "next/link";
import { CATEGORIES, categoryHref, type CategorySlug } from "../../lib/categories";
import { countTools } from "../../lib/catalog";

// Two categories are the tips of the magnet, and the others are pulled in between and below.
const ORDER: CategorySlug[] = ["pdf", "image", "video", "audio", "document", "ai"];
const TIPS = [0, 2];

/** The brand symbol, large enough to be the menu of categories. */
export default function Magnet() {
  return (
    <nav aria-label="Tool categories" className="@container w-full max-w-[342px] md:max-w-[560px] lg:max-w-[540px]">
      <div className="grid grid-cols-3 gap-[2.4cqw]">
        <svg aria-hidden="true" viewBox="0 0 540 297" className="col-span-3 block w-full">
          <path fill="var(--color-bar-brand)" d="M0 297V270A270 270 0 0 1 540 270V297H368.7V270A98.7 98.7 0 0 0 171.3 270V297Z" />
        </svg>
        {ORDER.map((slug, index) => {
          const { name, icon: Icon } = CATEGORIES.find((category) => category.slug === slug)!;
          const { ready } = countTools(slug);
          const tip = TIPS.includes(index);
          return (
            <Link
              key={slug} href={categoryHref(slug)}
              className={`flex min-h-[29.5cqw] flex-col items-center justify-center gap-1.5 border px-1 text-center md:min-h-[23.5cqw] md:gap-2 ${
                tip ? "border-tip bg-tip text-on-tip hover:bg-tip/90" : "rounded-xl border-line bg-surface hover:border-brand hover:bg-tint"
              }`}
            >
              <Icon aria-hidden strokeWidth={1.8} className={`size-[26px] md:size-[34px] ${tip ? "" : "text-accent"}`} />
              <span>
                <span className="block font-bold leading-tight tracking-tight md:text-xl">{name}</span>
                <span className="block text-sm leading-tight md:text-base">{ready > 0 ? `${ready} tools` : "Coming soon"}</span>
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
