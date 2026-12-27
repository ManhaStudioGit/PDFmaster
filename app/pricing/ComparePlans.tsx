import { Check } from "lucide-react";
import Chip from "../components/ui/Chip";
import { COMPARISON, PLANNED, PLANS, type PlanName } from "../lib/plans";

const cell = "border-t border-line px-3 py-3.5 text-left md:px-4";

function Value({ value }: { value: string | boolean }) {
  if (value === false) return <span className="text-muted">No</span>;
  if (value === true) return <><Check aria-hidden className="size-5 text-accent" /><span className="sr-only">Yes</span></>;
  return value;
}

/** Wider than a phone, so it scrolls sideways there. */
function PlanTable({ order, className }: { order: PlanName[]; className: string }) {
  return (
    <div role="region" aria-label="Plans side by side" tabIndex={0} className={`relative mt-5 overflow-x-auto rounded-[14px] border border-line bg-surface ${className}`}>
      <table className="w-full min-w-[720px] table-fixed border-separate border-spacing-0 text-[15px]">
        <thead>
          <tr>
            <th scope="col" className="sticky left-0 z-10 w-[150px] bg-surface px-3 py-3.5 text-left align-top font-bold md:w-[34%] md:px-4">What you get</th>
            {order.map((plan) => (
              <th key={plan} scope="col" className={`px-3 py-3.5 text-left align-top font-bold md:px-4 ${plan === "Pro" ? "bg-tint" : ""}`}>
                {plan}{PLANNED.includes(plan) && <span className="block text-sm font-medium text-muted">Coming soon</span>}
              </th>
            ))}
          </tr>
        </thead>
        {COMPARISON.map(({ title, soon, rows }) => (
          <tbody key={title}>
            <tr>
              <th scope="rowgroup" colSpan={5} className={`${cell} bg-canvas`}>
                <span className="sticky left-3 md:left-4"><Chip kind={soon ? "warning" : "success"}>{title}</Chip></span>
              </th>
            </tr>
            {rows.map(({ name, values }) => (
              <tr key={name}>
                <th scope="row" className={`${cell} sticky left-0 z-10 bg-surface font-medium`}>{name}</th>
                {order.map((plan) => (
                  <td key={plan} className={`${cell} ${plan === "Pro" ? "bg-tint font-semibold" : ""}`}><Value value={values[PLANS.indexOf(plan)]} /></td>
                ))}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}

export default function ComparePlans() {
  return (
    <section aria-labelledby="compare" className="page-width scroll-mt-4 pt-12 lg:pt-16">
      <h2 id="compare" className="section-title">Compare plans</h2>
      <PlanTable order={PLANS} className="max-md:hidden" />
      <PlanTable order={["Pro", "Free", "Guest", "Business"]} className="md:hidden" />
    </section>
  );
}
