import { cacheLife } from "next/cache";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

// Shows how many people have joined, refreshed every few minutes.
// Hidden until the list is big enough to be worth mentioning.
const MIN_TO_SHOW = 25;

async function getWaitlistCount() {
  "use cache";
  cacheLife("minutes");
  const admin = getSupabaseAdmin();
  if (!admin) return null;
  const { count, error } = await admin
    .from("waitlist")
    .select("id", { count: "exact", head: true })
    .neq("status", "unsubscribed");
  return error ? null : count;
}

export default async function WaitlistCount() {
  const count = await getWaitlistCount();
  if (!count || count < MIN_TO_SHOW) return null;
  return (
    <p className="text-sm text-slate-300">
      <span className="font-semibold text-white">{count.toLocaleString("en-US")}</span> learners are already on the list
    </p>
  );
}
