import type { Metadata } from "next";
import SiteFooter from "../components/site/SiteFooter";
import SiteHeader from "../components/site/SiteHeader";
import ComparePlans from "./ComparePlans";
import Plans from "./Plans";

export const metadata: Metadata = {
  title: "Pricing: Free Today, With or Without Account",
  description: "All tools are free today, with or without an account. See what Pro and Business will add.",
};

const QUESTIONS = [
  { question: "What counts as a file?", answer: "Each file you save with Edit, Sign, Redact, Protect or PDF to Word. Opening, previewing and undoing are free." },
  { question: "What is an AI credit?", answer: "One credit will cover five pages to summarize or one page to translate. The AI tools are not ready yet." },
  { question: "Will I be able to cancel Pro?", answer: "Yes, in two steps in your dashboard. You will keep Pro until the paid period ends." },
];

export default function Pricing() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader current="pricing" />
      <Plans />
      <ComparePlans />
      <section aria-label="Questions" className="page-width grid flex-1 content-start gap-10 pb-24 pt-16 md:grid-cols-3 lg:gap-16 lg:pb-32 lg:pt-24">
        {QUESTIONS.map(({ question, answer }) => (
          <div key={question}>
            <h2 className="font-heading text-[19px] font-bold tracking-tight">{question}</h2>
            <p className="mt-3 text-muted">{answer}</p>
          </div>
        ))}
      </section>
      <SiteFooter />
    </div>
  );
}
