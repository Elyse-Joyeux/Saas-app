import "server-only";
import { getUser } from "@/lib/auth";
import { isAdminEmail } from "@/lib/admin";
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
      isAdmin: false,
    };
  }
  const billing = await getBilling(user.id);
  const plan = billing.plan;
  // Admins (confirmed email listed in ADMIN_EMAILS) get every feature without paying.
  const admin = Boolean(user.emailVerified && isAdminEmail(user.email));
  const pro = plan === "pro" || admin;
  const core = plan === "core" || pro;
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
    isAdmin: admin,
  };
}

// Basic plan: transcripts are kept for this many lessons.
export const BASIC_SAVED_TRANSCRIPTS = 3;
export const BASIC_MONTHLY_CONVERSATIONS = 20;
