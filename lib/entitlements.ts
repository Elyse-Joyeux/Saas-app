import "server-only";
import { auth } from "@clerk/nextjs/server";

// Plan features from Clerk Billing (feature slugs as configured in the Clerk dashboard).
export async function getEntitlements() {
  const { userId, has } = await auth();
  if (!userId) {
    return { userId: null, plan: null, unlimitedHistory: false, progressReport: false, dashboard: false, reminders: false, prioritySupport: false };
  }
  const pro = has({ plan: "pro" });
  const core = pro || has({ plan: "core" });
  return {
    userId,
    plan: pro ? "pro" : core ? "core" : has({ plan: "basic" }) ? "basic" : null,
    unlimitedHistory: core || has({ feature: "save_conversation_history" }),
    progressReport: core || has({ feature: "monthly_progress_report" }),
    dashboard: pro || has({ feature: "full_performance_dashboard" }),
    reminders: pro || has({ feature: "daily_learning_reminders" }),
    prioritySupport: pro || has({ feature: "priority_support" }),
  } as const;
}

// Basic plan: transcripts are kept for this many lessons.
export const BASIC_SAVED_TRANSCRIPTS = 3;
