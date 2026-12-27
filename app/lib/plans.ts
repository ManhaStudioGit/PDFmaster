export type PlanName = "Guest" | "Free" | "Pro" | "Business";

export const PLANS: PlanName[] = ["Guest", "Free", "Pro", "Business"];

/** Plans nobody can buy yet. */
export const PLANNED: PlanName[] = ["Pro", "Business"];

export const PRO_PRICE = {
  monthly: { price: "$5", per: "a month" },
  yearly: { price: "$48", per: "a year, $4 a month" },
};

/** true and false are shown as a tick and "No". The values follow the order of PLANS. */
type Row = { name: string; values: (string | boolean)[] };

export const COMPARISON: { title: string; soon?: boolean; rows: Row[] }[] = [
  {
    title: "Ready today",
    rows: [
      { name: "Files with Edit, Sign, Redact, Protect and PDF to Word", values: ["25 in total", "50 in total", "1,000 a month", "Shared"] },
      { name: "Files with all other tools", values: ["No limit", "No limit", "No limit", "No limit"] },
      { name: "Usage and favorites in your dashboard", values: [true, true, true, true] },
    ],
  },
  {
    title: "Coming soon",
    soon: true,
    rows: [
      { name: "PDF/A", values: [false, "2 to try", true, true] },
      { name: "AI credits a month", values: ["0", "10", "500", "Shared"] },
      { name: "Payment history", values: [false, true, true, true] },
      { name: "Members and roles", values: [false, false, false, true] },
    ],
  },
];
