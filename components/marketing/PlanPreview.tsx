import { Check, X } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

type Plan = {
  name: string;
  price: string;
  blurb: string;
  featured?: boolean;
  badge?: string;
  cta: string;
  href: string;
  items: { label: string; included: boolean }[];
};

const plans: Plan[] = [
  {
    name: "Basic plan",
    price: "$0/mnt",
    blurb: "Perfect for testing the waters.",
    cta: "Get Started Free",
    href: "/sign-up",
    items: [
      { label: "10 Conversations/month", included: true },
      { label: "3 Active Companions", included: true },
      { label: "Basic Session Recaps", included: true },
      { label: "Monthly Progress Reports", included: false },
      { label: "Save Conversation History", included: false },
      { label: "Full Performance Dashboards", included: false },
    ],
  },
  {
    name: "Core Learner",
    price: "$12/mnt",
    blurb: "More Companions. More growth.",
    featured: true,
    badge: "Most popular!",
    cta: "Upgrade to Core",
    href: "/subscription",
    items: [
      { label: "Everything in Free", included: true },
      { label: "Unlimited Conversations", included: true },
      { label: "Up to 10 Active Companions", included: true },
      { label: "Save Conversation History", included: true },
      { label: "Inline Quizzes & Recaps", included: true },
      { label: "Monthly Progress Reports", included: true },
    ],
  },
  {
    name: "Pro Companion",
    price: "$29/mnt",
    blurb: "Your personal AI-powered academy.",
    cta: "Upgrade to Pro",
    href: "/subscription",
    items: [
      { label: "Everything in Core", included: true },
      { label: "Unlimited Companions", included: true },
      { label: "Full Performance Dashboards", included: true },
      { label: "Daily Learning Reminders", included: true },
      { label: "Early Access to New Features", included: true },
      { label: "Priority Support", included: true },
    ],
  },
];

export default function PlanPreview({
  ctaOverride,
}: {
  ctaOverride?: { href: string; label?: string };
}) {
  return (
    <div className="grid items-stretch gap-5 lg:grid-cols-3">
      {plans.map((plan) => (
        <article
          key={plan.name}
          className={cn("plan-card", plan.featured && "plan-card-featured lg:-translate-y-2")}
        >
          <div className="mb-6 flex flex-col items-center text-center">
            {plan.badge ? (
              <span className="cta-badge mb-3">{plan.badge}</span>
            ) : (
              <span className="mb-3 h-7" />
            )}
            <h3 className="text-lg font-semibold text-white">{plan.name}</h3>
            <p className="mt-2 text-4xl font-bold text-white">{plan.price}</p>
            <p className="mt-2 text-sm text-slate-400">{plan.blurb}</p>
          </div>
          <ul className="flex flex-1 flex-col gap-3 text-sm">
            {plan.items.map((item) => (
              <li key={item.label} className="flex items-start gap-2">
                {item.included ? (
                  <Check className="mt-0.5 size-4 shrink-0 text-cyan-300" aria-hidden="true" />
                ) : (
                  <X className="mt-0.5 size-4 shrink-0 text-rose-400" aria-hidden="true" />
                )}
                <span className={item.included ? "text-slate-200" : "text-slate-500"}>{item.label}</span>
              </li>
            ))}
          </ul>
          <Link
            href={ctaOverride?.href ?? plan.href}
            className={cn(
              "mt-8 w-full justify-center",
              plan.featured || plan.name === "Pro Companion" ? "btn-primary" : "btn-ghost",
            )}
          >
            {ctaOverride?.label ?? plan.cta}
          </Link>
        </article>
      ))}
    </div>
  );
}
