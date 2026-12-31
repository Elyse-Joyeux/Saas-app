import { getPlans } from "@/lib/plans";
import PlanCards from "@/components/marketing/PlanCards";

// Pricing cards for Mentoro's plans (see lib/plans.ts).
export default async function PlanPreview({ ctaOverride }: { ctaOverride?: { href: string; label?: string } }) {
  const plans = await getPlans();
  return <PlanCards plans={plans} ctaOverride={ctaOverride} />;
}
