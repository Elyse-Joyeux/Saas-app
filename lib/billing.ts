import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPolar } from "@polar-sh/sdk/2026-10";
import type { PlanSlug } from "@/lib/plans";

// Polar is Mentoro's payment provider (merchant of record). Each paid plan has a
// monthly and a yearly product in Polar; put their IDs in these env vars.
const PRODUCTS = {
  core: { month: process.env.POLAR_PRODUCT_CORE_MONTHLY, year: process.env.POLAR_PRODUCT_CORE_YEARLY },
  pro: { month: process.env.POLAR_PRODUCT_PRO_MONTHLY, year: process.env.POLAR_PRODUCT_PRO_YEARLY },
} as const;

export type BillingInterval = "month" | "year";

export function isBillingConfigured() {
  return Boolean(process.env.POLAR_ACCESS_TOKEN);
}

export function getPolar() {
  const accessToken = process.env.POLAR_ACCESS_TOKEN;
  if (!accessToken) return null;
  return createPolar({
    accessToken,
    environment: process.env.POLAR_SERVER === "sandbox" ? "sandbox" : "production",
    timeout: 15,
  });
}

export function getProductId(plan: "core" | "pro", interval: BillingInterval) {
  return PRODUCTS[plan][interval] || null;
}

function planForProduct(productId: string): { plan: "core" | "pro"; interval: BillingInterval } | null {
  for (const plan of ["pro", "core"] as const) {
    for (const interval of ["month", "year"] as const) {
      if (PRODUCTS[plan][interval] && PRODUCTS[plan][interval] === productId) return { plan, interval };
    }
  }
  return null;
}

export type Billing = {
  plan: PlanSlug;
  interval: BillingInterval | null;
  status: string | null;
  renewsAt: string | null;
  cancelAtPeriodEnd: boolean;
  hasCustomer: boolean;
  /** False when Polar could not be reached; the plan then falls back to Basic. */
  checked: boolean;
};

export const billingTag = (userId: string) => `billing:${userId}`;

const BASIC: Billing = { plan: "basic", interval: null, status: null, renewsAt: null, cancelAtPeriodEnd: false, hasCustomer: false, checked: true };

async function fetchBilling(userId: string): Promise<Billing> {
  const polar = getPolar();
  if (!polar) return BASIC;
  try {
    const state = await polar.customers.getStateExternal(userId);
    const subs = (state.active_subscriptions ?? [])
      .map((s) => ({ s, match: planForProduct(s.product_id) }))
      .filter((x) => x.match)
      .sort((a, b) => (a.match!.plan === "pro" ? -1 : 1) - (b.match!.plan === "pro" ? -1 : 1));
    const best = subs[0];
    if (!best) return { ...BASIC, hasCustomer: true };
    return {
      plan: best.match!.plan,
      interval: best.match!.interval,
      status: best.s.status,
      renewsAt: best.s.current_period_end ?? null,
      cancelAtPeriodEnd: Boolean(best.s.cancel_at_period_end),
      hasCustomer: true,
      checked: true,
    };
  } catch (error) {
    // 404: this learner has never bought anything, so they are on Basic.
    const status = (error as { statusCode?: number; status?: number })?.statusCode ?? (error as { status?: number })?.status;
    if (status === 404 || /not.?found/i.test(String((error as Error)?.message))) return BASIC;
    throw error;
  }
}

// Cached for a few minutes per learner. The Polar webhook clears it right away
// when a subscription changes.
async function cachedBilling(userId: string): Promise<Billing> {
  "use cache";
  cacheTag(billingTag(userId));
  cacheLife("minutes");
  return fetchBilling(userId);
}

// If Polar can't be reached the learner is treated as Basic for this request
// (failures are not cached).
export async function getBilling(userId: string): Promise<Billing> {
  try {
    return await cachedBilling(userId);
  } catch {
    return { ...BASIC, checked: false };
  }
}

// Uncached, for background jobs.
export async function getBillingFresh(userId: string): Promise<Billing> {
  try {
    return await fetchBilling(userId);
  } catch {
    return { ...BASIC, checked: false };
  }
}
