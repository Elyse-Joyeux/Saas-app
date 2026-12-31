import { getPlans } from "@/lib/plans";
import PlanCards from "@/components/marketing/PlanCards";

// Pricing cards built from the live Clerk Billing plans.
export default async function PlanPreview({ ctaOverride }: { ctaOverride?: { href: string; label?: string } }) {
  const plans = await getPlans();
  return <PlanCards plans={plans} ctaOverride={ctaOverride} />;
}
