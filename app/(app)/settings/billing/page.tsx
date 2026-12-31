import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CheckCircle2, CreditCard, ExternalLink } from "lucide-react";
import { getEntitlements } from "@/lib/entitlements";
import { getPlan, plans } from "@/lib/plans";
import PlanCards from "@/components/marketing/PlanCards";

type Search = Promise<{ checkout?: string; portal?: string }>;

async function Billing({ searchParams }: { searchParams: Search }) {
  const ent = await getEntitlements();
  if (!ent.userId || !ent.billing) redirect("/sign-in?redirect_url=/settings/billing");
  const params = await searchParams;
  const b = ent.billing;
  const plan = getPlan(b.plan);
  const renew = b.renewsAt ? new Date(b.renewsAt).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" }) : null;
  const amount = plan ? (b.interval === "year" ? plan.yearly : plan.monthly) : 0;
  const price = Number.isInteger(amount) ? amount : amount.toFixed(2);

  return (
    <>
      {params.checkout === "success" && (
        <p role="status" className="flex items-center gap-2 rounded-[0.8rem] bg-emerald-400/10 p-3 text-sm text-emerald-200">
          <CheckCircle2 className="size-4" aria-hidden="true" />
          Thanks for subscribing! Your plan can take a minute to appear. Refresh if it still shows Basic.
        </p>
      )}
      {params.portal === "none" && (
        <p role="status" className="rounded-[0.8rem] bg-white/5 p-3 text-sm text-slate-300">You don&apos;t have any purchases yet, so there&apos;s nothing to manage. Pick a plan below to upgrade.</p>
      )}
      {params.portal === "unavailable" && (
        <p role="status" className="rounded-[0.8rem] bg-amber-400/10 p-3 text-sm text-amber-200">Billing isn&apos;t set up yet. Please try again later.</p>
      )}
      {!b.checked && (
        <p role="status" className="rounded-[0.8rem] bg-amber-400/10 p-3 text-sm text-amber-200">We couldn&apos;t reach the billing service, so your plan may show as Basic for a moment. Refresh to try again.</p>
      )}

      <section className="surface-card flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-[#6b5bff]/20">
            <CreditCard className="size-5 text-cyan-300" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs text-slate-400">Current plan</p>
            <p className="text-lg font-semibold">{plan?.name ?? "Basic plan"}</p>
            {b.plan !== "basic" && (
              <p className="text-xs text-slate-400">
                ${price} / {b.interval === "year" ? "year" : "month"}
                {renew && (b.cancelAtPeriodEnd ? ` · ends ${renew}` : ` · renews ${renew}`)}
              </p>
            )}
          </div>
        </div>
        {b.hasCustomer && (
          <a href="/api/billing/portal" className="btn-ghost gap-2">
            Manage subscription <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
        )}
      </section>
      <p className="text-xs text-slate-500">
        Payments, invoices and tax are handled by Polar, our payment partner. Use &quot;Manage subscription&quot; to change plan, update your card, download invoices or cancel.
      </p>

      {b.plan !== "pro" && (
        <section className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold">{b.plan === "basic" ? "Upgrade your plan" : "Plans"}</h2>
          <PlanCards plans={plans} currentPlan={b.plan} />
        </section>
      )}
      <p className="text-sm text-slate-400">Questions about billing? <Link href="/help#billing" className="text-cyan-300 underline">Read the billing FAQ</Link> or <Link href="/contact" className="text-cyan-300 underline">contact us</Link>.</p>
    </>
  );
}

export default function BillingPage({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={<div className="surface-card h-60 animate-pulse" aria-busy="true" />}>
      <Billing searchParams={searchParams} />
    </Suspense>
  );
}
