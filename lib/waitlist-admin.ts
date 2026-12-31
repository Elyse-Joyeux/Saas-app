import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export type WaitlistRow = {
  id: string;
  email: string;
  name: string | null;
  role: string | null;
  source: string;
  referral_code: string | null;
  referred_by: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  status: string;
  confirmation_sent_at: string | null;
  created_at: string;
};

export const WAITLIST_COLUMNS =
  "id, email, name, role, source, referral_code, referred_by, utm_source, utm_medium, utm_campaign, status, confirmation_sent_at, created_at";

const PAGE_SIZE = 50;

export async function getWaitlistPage({ q, page }: { q?: string; page: number }) {
  const admin = getSupabaseAdmin();
  if (!admin) return { configured: false as const };

  let query = admin
    .from("waitlist")
    .select(WAITLIST_COLUMNS, { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  const term = q?.trim().replace(/[%,()]/g, "");
  if (term) query = query.or(`email.ilike.%${term}%,name.ilike.%${term}%`);

  const { data, count, error } = await query;
  if (error) return { configured: true as const, error: error.message, rows: [], total: 0, pageSize: PAGE_SIZE };
  return {
    configured: true as const,
    rows: (data ?? []) as WaitlistRow[],
    total: count ?? 0,
    pageSize: PAGE_SIZE,
  };
}

export async function getWaitlistStats() {
  const admin = getSupabaseAdmin();
  if (!admin) return null;

  const day = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const week = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const countWhere = (build: (q: ReturnType<typeof base>) => ReturnType<typeof base>) => build(base());
  function base() {
    return admin!.from("waitlist").select("id", { count: "exact", head: true });
  }

  const [total, lastDay, lastWeek, emailed, unsubscribed, roleRows, referralRows] = await Promise.all([
    base(),
    countWhere((q) => q.gte("created_at", day)),
    countWhere((q) => q.gte("created_at", week)),
    countWhere((q) => q.not("confirmation_sent_at", "is", null)),
    countWhere((q) => q.eq("status", "unsubscribed")),
    admin.from("waitlist").select("role").limit(10000),
    admin.from("waitlist").select("referred_by").not("referred_by", "is", null).limit(10000),
  ]);

  const tally = (values: (string | null)[]) => {
    const map = new Map<string, number>();
    for (const value of values) map.set(value ?? "not given", (map.get(value ?? "not given") ?? 0) + 1);
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  };

  const topReferrers = tally((referralRows.data ?? []).map((row) => row.referred_by as string)).slice(0, 5);
  let referrerEmails = new Map<string, string>();
  if (topReferrers.length) {
    const { data } = await admin
      .from("waitlist")
      .select("email, referral_code")
      .in(
        "referral_code",
        topReferrers.map(([code]) => code),
      );
    referrerEmails = new Map((data ?? []).map((row) => [row.referral_code as string, row.email as string]));
  }

  return {
    total: total.count ?? 0,
    lastDay: lastDay.count ?? 0,
    lastWeek: lastWeek.count ?? 0,
    emailed: emailed.count ?? 0,
    unsubscribed: unsubscribed.count ?? 0,
    roles: tally((roleRows.data ?? []).map((row) => row.role as string | null)),
    topReferrers: topReferrers.map(([code, count]) => ({ code, count, email: referrerEmails.get(code) ?? code })),
  };
}

export async function getAllWaitlistRows() {
  const admin = getSupabaseAdmin();
  if (!admin) return null;
  const rows: WaitlistRow[] = [];
  const batch = 1000;
  for (let from = 0; ; from += batch) {
    const { data, error } = await admin
      .from("waitlist")
      .select(WAITLIST_COLUMNS)
      .order("created_at", { ascending: true })
      .range(from, from + batch - 1);
    if (error) throw new Error(error.message);
    rows.push(...((data ?? []) as WaitlistRow[]));
    if (!data || data.length < batch) break;
  }
  return rows;
}
