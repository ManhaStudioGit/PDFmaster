"use client";

import { count } from "../lib/pageOrder";

export type Bar = { key: string; total: number; /** Under the bar. */ label: string; /** In full, such as "Sunday, 27 December". */ name: string };

/** A round number with some room above the largest value, that can be halved. */
function topOf(largest: number) {
  const step = 10 ** Math.floor(Math.log10(Math.max(1, largest)));
  return Math.max(4, [1, 2, 4, 6, 8, 10, 12].map((times) => times * step).find((top) => top >= largest * 1.12)!);
}

/** Files over time. Each column shows its number on hover, and a table says the same to screen readers. */
export default function BarChart({ bars, title }: { bars: Bar[]; title: string }) {
  const largest = Math.max(...bars.map(({ total }) => total));
  const top = topOf(largest);
  const every = bars.length > 14 ? 7 : bars.length > 7 ? 2 : 1;
  return (
    <>
      <div aria-hidden className="flex gap-3 pt-2 text-sm tabular-nums text-muted">
        <div className="flex h-44 flex-col justify-between text-right *:h-0 *:-translate-y-2.5"><span>{top}</span><span>{top / 2}</span><span>0</span></div>
        <div className="min-w-0 flex-1">
          <div className="relative h-44">
            {[0, 50].map((place) => <span key={place} className="absolute inset-x-0 border-t border-line" style={{ top: `${place}%` }} />)}
            <span className="absolute inset-x-0 bottom-0 border-t border-control" />
            <div className="absolute inset-0 flex">
              {bars.map(({ key, total, name }, index) => (
                <div key={key} className="group relative flex h-full min-w-0 flex-1 items-end justify-center">
                  <span className="absolute inset-0 rounded-md group-hover:bg-tint" />
                  <span className="relative w-[62%] max-w-7 rounded-t bg-accent" style={{ height: `${(total / top) * 100}%` }}>
                    {total > 0 && total === largest && bars.findIndex((bar) => bar.total === largest) === index && (
                      <span className="absolute -top-6 left-1/2 -translate-x-1/2 font-semibold text-ink group-hover:hidden">{total}</span>
                    )}
                  </span>
                  <span
                    className={`pointer-events-none absolute bottom-full z-10 hidden whitespace-nowrap rounded-lg bg-tip px-3 py-1.5 text-on-tip group-hover:block ${index < bars.length / 4 ? "left-0" : index >= (bars.length * 3) / 4 ? "right-0" : ""}`}
                  >
                    <strong className="font-semibold">{count(total, "file")}</strong><br />{name}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-2 flex">
            {bars.map(({ key, label }, index) => (
              <span key={key} className={`flex min-w-0 flex-1 ${bars.length > 14 && index === bars.length - 1 ? "justify-end" : "justify-center"}`}><span className="whitespace-nowrap">{(bars.length - 1 - index) % every === 0 && label}</span></span>
            ))}
          </div>
        </div>
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <thead><tr><th scope="col">Time</th><th scope="col">Files saved</th></tr></thead>
        <tbody>{bars.map(({ key, name, total }) => <tr key={key}><th scope="row">{name}</th><td>{total}</td></tr>)}</tbody>
      </table>
    </>
  );
}
