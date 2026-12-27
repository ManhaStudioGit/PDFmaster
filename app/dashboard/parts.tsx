import Link from "next/link";

/** The top of a dashboard page. */
export function PageHead({ title, intro, children }: { title: string; intro: string; children?: React.ReactNode }) {
  return (
    <div className="mb-9 flex flex-col gap-6 md:flex-row md:items-end md:justify-between lg:mb-12">
      <div>
        <h1 className="font-display text-[34px] font-semibold leading-tight tracking-tight lg:text-[40px]">{title}</h1>
        <p className="mt-2 text-lg text-muted">{intro}</p>
      </div>
      {children}
    </div>
  );
}

type CardProps = { title: string; link?: { href: string; name: string }; tint?: boolean; className?: string; children: React.ReactNode };

export function Card({ title, link, tint = false, className = "", children }: CardProps) {
  return (
    <section aria-label={title} className={`min-w-0 rounded-2xl border p-6 lg:p-8 ${tint ? "border-transparent bg-tint" : "border-line bg-surface"} ${className}`}>
      <div className="mb-5 flex min-h-9 items-center justify-between gap-4">
        <h2 className="font-heading text-[19px] font-bold tracking-tight">{title}</h2>
        {link && <Link href={link.href} className="-my-1 flex min-h-11 flex-none items-center font-semibold text-accent underline underline-offset-2">{link.name}</Link>}
      </div>
      {children}
    </section>
  );
}

/** A bar that fills up. The numbers beside it say the same. */
export function Meter({ share, className = "" }: { share: number; className?: string }) {
  return (
    <div aria-hidden className={`h-2 overflow-hidden rounded-full bg-canvas ${className}`}>
      <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(1, share) * 100}%` }} />
    </div>
  );
}
