import type { Metadata } from "next";
import SiteFooter from "@/components/marketing/SiteFooter";
import { Suspense } from "react";
import { Check, Minus } from "lucide-react";
import PlanPreview from "@/components/marketing/PlanPreview";
import FaqList from "@/components/marketing/FaqList";
import { billingFaqs } from "@/lib/faqs";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Start free, upgrade anytime. Compare Mentoro's Basic, Core Learner and Pro Companion plans.",
};

const rows: { label: string; basic: string | boolean; core: string | boolean; pro: string | boolean }[] = [
  { label: "Voice conversations", basic: "20 / month", core: "Unlimited", pro: "Unlimited" },
  { label: "Active companions", basic: "3", core: "10", pro: "Unlimited" },
  { label: "Session recaps", basic: true, core: true, pro: true },
  { label: "Saved transcripts", basic: "Last 3", core: "All", pro: "All" },
  { label: "Weekly goal tracking", basic: true, core: true, pro: true },
  { label: "Monthly progress report", basic: false, core: true, pro: true },
  { label: "Full performance dashboard", basic: false, core: false, pro: true },
  { label: "Daily learning reminders", basic: false, core: false, pro: true },
  { label: "Early access to new features", basic: false, core: false, pro: true },
  { label: "Priority support", basic: false, core: false, pro: true },
];

function Cell({ value }: { value: string | boolean }) {
  if (value === true) return <Check className="mx-auto size-4 text-cyan-300" aria-label="Included" />;
  if (value === false) return <Minus className="mx-auto size-4 text-slate-600" aria-label="Not included" />;
  return <span>{value}</span>;
}

export default function PricingPage() {
  return (
    <>
    <main className="flex w-full max-w-[1400px] flex-col gap-14 lg:px-10">
      <section className="mx-auto max-w-3xl text-center">
        <h1 className="text-4xl sm:text-5xl">Choose your learning journey</h1>
        <p className="mt-3 text-slate-400">Start free, upgrade anytime. Every plan includes real-time voice tutors in every subject.</p>
      </section>

      <Suspense fallback={<div className="grid gap-5 md:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="surface-card h-96 animate-pulse" />)}</div>}>
        <PlanPreview />
      </Suspense>

      <section aria-labelledby="compare">
        <h2 id="compare" className="mb-5 text-center text-2xl font-bold">Compare plans</h2>
        <div className="surface-card overflow-x-auto p-2">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="text-left text-slate-400">
                <th className="p-3 font-medium">Feature</th>
                <th className="p-3 text-center font-medium">Basic</th>
                <th className="p-3 text-center font-medium text-white">Core Learner</th>
                <th className="p-3 text-center font-medium">Pro Companion</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label} className="border-t border-white/5">
                  <th scope="row" className="p-3 text-left font-normal text-slate-200">{r.label}</th>
                  <td className="p-3 text-center text-slate-300"><Cell value={r.basic} /></td>
                  <td className="bg-[#6b5bff]/10 p-3 text-center text-white"><Cell value={r.core} /></td>
                  <td className="p-3 text-center text-slate-300"><Cell value={r.pro} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="pricing-faq" className="mx-auto w-full max-w-3xl">
        <h2 id="pricing-faq" className="mb-5 text-center text-2xl font-bold">Billing questions</h2>
        <FaqList items={billingFaqs} />
      </section>
    </main>
    <SiteFooter />
    </>
  );
}
