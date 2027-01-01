"use client";

import { useState } from "react";
import Link from "next/link";
import { Award, Check, Layers, Zap } from "lucide-react";
import type { Plan } from "@/lib/plans";
import { cn } from "@/lib/utils";

const icons = [Zap, Layers, Award];

function price(plan: Plan, annual: boolean) {
  const value = annual ? plan.annualMonthly : plan.monthly;
  return `${plan.currencySymbol}${Number.isInteger(value) ? value : value.toFixed(2)}`;
}

export default function PlanCards({
  plans,
  ctaOverride,
  currentPlan = null,
}: {
  plans: Plan[];
  ctaOverride?: { href: string; label?: string };
  /** The signed-in learner's plan, if known. */
  currentPlan?: string | null;
}) {
  const [annual, setAnnual] = useState(false);
  const featuredSlug = plans.find((plan) => plan.slug === "core")?.slug ?? plans[1]?.slug;
  const maxSaving = Math.max(
    0,
    ...plans.filter((p) => p.monthly > 0).map((p) => Math.round((1 - p.annualMonthly / p.monthly) * 100)),
  );

  return (
    <div className="flex flex-col items-center gap-8">
      <div role="radiogroup" aria-label="Billing period" className="flex rounded-[0.9rem] border border-white/10 bg-[#040a28] p-1 text-sm">
        {[
          { value: false, label: "Monthly" },
          { value: true, label: maxSaving ? `Yearly · save up to ${maxSaving}%` : "Yearly" },
        ].map((option) => (
          <button
            key={option.label}
            type="button"
            role="radio"
            aria-checked={annual === option.value}
            onClick={() => setAnnual(option.value)}
            className={cn(
              "min-h-10 rounded-[0.7rem] px-4 font-semibold transition",
              annual === option.value ? "bg-linear-to-r from-[#6b5bff] to-[#00e3fd] text-[#040a28]" : "text-slate-300 hover:text-white",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div className="flex w-full flex-wrap items-stretch justify-center gap-5">
        {plans.map((plan, index) => {
          const featured = plan.slug === featuredSlug;
          const Icon = icons[index % icons.length];
          const free = plan.monthly === 0;
          const current = currentPlan === plan.slug;
          const href = ctaOverride?.href ?? (free ? (currentPlan ? "/companions" : "/sign-up") : `/api/billing/checkout?plan=${plan.slug}&interval=${annual ? "year" : "month"}`);
          const label = ctaOverride?.label ?? (current ? "Current plan" : free ? (currentPlan ? "Start learning" : "Get Started Free") : `Upgrade to ${plan.name.split(" ")[0]}`);
          return (
            <article key={plan.slug} className={cn("plan-card h-auto min-w-0 max-w-[460px] flex-[1_1_320px]", featured && "plan-card-featured")}>
              <div className="mb-6 flex flex-col items-center text-center">
                {featured ? <span className="cta-badge mb-3">Most popular!</span> : null}
                <span
                  className={cn(
                    "mb-3 flex size-11 items-center justify-center rounded-full border",
                    index === 0 ? "border-[#6b5bff]/50 bg-[#6b5bff]/20 text-violet-200" : "border-cyan-300/40 bg-cyan-300/10 text-cyan-200",
                  )}
                >
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className={cn("text-lg font-semibold", index === 0 ? "text-violet-300" : "text-cyan-300")}>{plan.name}</h3>
                <p className="mt-2 text-4xl font-bold text-white">
                  {price(plan, annual)}
                  <span className="text-2xl">/mo</span>
                </p>
                <p className="mt-1 h-5 text-xs text-slate-500">
                  {!free && annual ? `billed yearly (${plan.currencySymbol}${Number.isInteger(plan.yearly) ? plan.yearly : plan.yearly.toFixed(2)})` : ""}
                </p>
                <p className="mt-2 text-sm text-slate-400">{plan.description}</p>
              </div>
              <ul className="flex flex-1 flex-col gap-3 text-sm">
                {plan.features.map((feature) => (
                  <li key={feature.slug} className="flex items-start gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 rounded-full text-cyan-300" aria-hidden="true" />
                    <span className="text-slate-200">{feature.name}</span>
                  </li>
                ))}
              </ul>
              {current ? (
                <span className={cn("mt-8 inline-flex h-11 w-full items-center justify-center rounded-[0.8rem] border border-white/15 text-sm font-semibold text-slate-300")}>
                  {label}
                </span>
              ) : href.startsWith("/api/") ? (
                // A plain link: checkout is a server redirect and must not be prefetched.
                <a href={href} className={cn("mt-8 h-11 w-full justify-center", free ? "btn-signin" : "btn-primary")}>
                  {label}
                </a>
              ) : (
                <Link href={href} className={cn("mt-8 h-11 w-full justify-center", free ? "btn-signin" : "btn-primary")}>
                  {label}
                </Link>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
