import "server-only";
import { getUser } from "@/lib/auth";
import { getBilling, type Billing } from "@/lib/billing";
import type { PlanSlug } from "@/lib/plans";

// What the signed-in learner's plan includes. Every signed-in learner has at
// least Basic (free); Core and Pro come from an active Polar subscription.
export async function getEntitlements() {
  const user = await getUser();
  if (!user) {
    return {
      userId: null,
      plan: null as PlanSlug | null,
      billing: null as Billing | null,
      unlimitedHistory: false,
      unlimitedConversations: false,
      companionLimit: 0 as number | null,
      progressReport: false,
      dashboard: false,
      reminders: false,
      prioritySupport: false,
    };
  }
  const billing = await getBilling(user.id);
  const plan = billing.plan;
  const core = plan === "core" || plan === "pro";
  const pro = plan === "pro";
  return {
    userId: user.id,
    plan: plan as PlanSlug | null,
    billing: billing as Billing | null,
    unlimitedHistory: core,
    unlimitedConversations: core,
    companionLimit: (pro ? null : core ? 10 : 3) as number | null,
    progressReport: core,
    dashboard: pro,
    reminders: pro,
    prioritySupport: pro,
  };
}

// Basic plan: transcripts are kept for this many lessons.
export const BASIC_SAVED_TRANSCRIPTS = 3;
export const BASIC_MONTHLY_CONVERSATIONS = 20;
