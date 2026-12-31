import "server-only";
import { cacheLife } from "next/cache";
import { createClerkClient } from "@clerk/nextjs/server";

export type PlanFeature = { slug: string; name: string };

export type Plan = {
  slug: string;
  name: string;
  description: string;
  monthly: number;
  annualMonthly: number;
  currencySymbol: string;
  isDefault: boolean;
  features: PlanFeature[];
};

// Used when Clerk cannot be reached. Mirrors the plans configured in Clerk Billing.
const fallbackPlans: Plan[] = [
  {
    slug: "basic",
    name: "Basic plan",
    description: "Perfect for testing",
    monthly: 0,
    annualMonthly: 0,
    currencySymbol: "$",
    isDefault: true,
    features: [
      { slug: "20_conversations_month", name: "20 Conversations/month" },
      { slug: "3_active_companions", name: "3 Active Companions" },
      { slug: "basic_session_recaps", name: "Basic Session Recaps" },
      { slug: "save_up_to_3_conversations", name: "Save up to 3 Conversations" },
    ],
  },
  {
    slug: "core",
    name: "Core Learner",
    description: "More Companions. More growth.",
    monthly: 40,
    annualMonthly: 28,
    currencySymbol: "$",
    isDefault: false,
    features: [
      { slug: "everything", name: "Everything in Free" },
      { slug: "unlimited_conversations", name: "Unlimited Conversations" },
      { slug: "10_active_companions", name: "10 Active Companions" },
      { slug: "monthly_progress_report", name: "Monthly Progress Report" },
      { slug: "save_conversation_history", name: "Save Conversation History" },
      { slug: "inline_quizzes_recaps", name: "Inline quizzes & recaps" },
    ],
  },
  {
    slug: "pro",
    name: "Pro Companion",
    description: "Your personal AI-companion academy.",
    monthly: 68,
    annualMonthly: 56,
    currencySymbol: "$",
    isDefault: false,
    features: [
      { slug: "everything_in_core", name: "Everything in Core" },
      { slug: "unlimited_companions", name: "Unlimited Companions" },
      { slug: "early_access_to_new_features", name: "Early Access to New Features" },
      { slug: "full_performance_dashboard", name: "Full Performance Dashboard" },
      { slug: "daily_learning_reminders", name: "Daily Learning Reminders" },
      { slug: "priority_support", name: "Priority Support" },
    ],
  },
];

const order = ["basic", "core", "pro"];

// Plans come straight from Clerk Billing so the marketing pages always match checkout.
export async function getPlans(): Promise<Plan[]> {
  "use cache";
  cacheLife("hours");
  try {
    // A plain backend client: clerkClient() reads request headers, which a cached
    // function can't do.
    const secretKey = process.env.CLERK_SECRET_KEY;
    if (!secretKey) return fallbackPlans;
    const client = createClerkClient({ secretKey });
    const { data } = await client.billing.getPlanList({ payerType: "user" });
    const plans = data
      .filter((plan) => plan.publiclyVisible)
      .map((plan) => ({
        slug: plan.slug,
        name: plan.name,
        description: plan.description ?? "",
        monthly: (plan.fee?.amount ?? 0) / 100,
        annualMonthly: (plan.annualMonthlyFee?.amount ?? plan.fee?.amount ?? 0) / 100,
        currencySymbol: plan.fee?.currencySymbol ?? "$",
        isDefault: plan.isDefault,
        features: plan.features.map((feature) => ({ slug: feature.slug, name: feature.name })),
      }))
      .sort((a, b) => {
        const ai = order.indexOf(a.slug);
        const bi = order.indexOf(b.slug);
        return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi) || a.monthly - b.monthly;
      });
    return plans.length ? plans : fallbackPlans;
  } catch {
    return fallbackPlans;
  }
}
