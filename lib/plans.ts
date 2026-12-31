
export type PlanFeature = { slug: string; name: string };

export type Plan = {
  slug: string;
  name: string;
  description: string;
  monthly: number;
  /** Price per year on the yearly plan. */
  yearly: number;
  /** yearly / 12, for showing a per-month price. */
  annualMonthly: number;
  currencySymbol: string;
  isDefault: boolean;
  features: PlanFeature[];
};

// Mentoro's plans. Paid plans are sold through Polar: each one has a monthly and
// a yearly Polar product (IDs in POLAR_PRODUCT_* env vars, see lib/billing.ts).
export const plans: Plan[] = [
  {
    slug: "basic",
    name: "Basic plan",
    description: "Perfect for testing",
    monthly: 0,
    yearly: 0,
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
    monthly: 30,
    yearly: 315,
    annualMonthly: 315 / 12,
    currencySymbol: "$",
    isDefault: false,
    features: [
      { slug: "everything", name: "Everything in Basic" },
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
    monthly: 58.5,
    yearly: 688.3,
    annualMonthly: 688.3 / 12,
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

export type PlanSlug = "basic" | "core" | "pro";

export async function getPlans(): Promise<Plan[]> {
  return plans;
}

export function getPlan(slug: string) {
  return plans.find((p) => p.slug === slug) ?? null;
}
