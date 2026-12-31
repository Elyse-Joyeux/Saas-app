import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getBillingFresh } from "@/lib/billing";
import { isAdminEmail } from "@/lib/admin";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { isEmailConfigured, sendLearningReminder } from "@/lib/email";

// Daily learning reminders for Pro learners (feature: daily_learning_reminders).
// Vercel Cron calls this with "Authorization: Bearer <CRON_SECRET>".
// REMINDER_SCHEDULE=hourly (with an hourly cron, Vercel Pro) sends at each
// learner's chosen hour; the default (daily cron) sends once a day to everyone
// with reminders on who has not had a lesson that day.

const DAY = 86_400_000;

function authorized(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const got = Buffer.from(request.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  return got.length === want.length && timingSafeEqual(got, want);
}

function localParts(date: Date, timeZone: string) {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(date);
    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
    return { day: `${get("year")}-${get("month")}-${get("day")}`, hour: Number(get("hour")) };
  } catch {
    return { day: date.toISOString().slice(0, 10), hour: date.getUTCHours() };
  }
}

export async function GET(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ error: "SUPABASE_SERVICE_ROLE_KEY is not set." }, { status: 500 });
  if (!isEmailConfigured()) return NextResponse.json({ error: "SMTP is not configured." }, { status: 500 });

  const hourly = process.env.REMINDER_SCHEDULE === "hourly";
  const now = new Date();

  const { data: prefs, error } = await supabase
    .from("user_preferences")
    .select("user_id, reminder_hour, timezone, weekly_goal, last_reminder_at")
    .eq("daily_reminder", true)
    .limit(1000);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const due = (prefs ?? []).filter((p) => {
    const local = localParts(now, p.timezone);
    if (hourly && local.hour !== p.reminder_hour) return false;
    if (p.last_reminder_at && localParts(new Date(p.last_reminder_at), p.timezone).day === local.day) return false;
    return true;
  });

  let sent = 0;
  let skipped = 0;
  const failures: string[] = [];

  for (const p of due) {
    try {
      const { data: account } = await supabase.auth.admin.getUserById(p.user_id);
      const email = account.user?.email;
      if (!email || !account.user?.email_confirmed_at) { skipped++; continue; }

      // Reminders are a Pro feature (admins included): confirm the plan with Polar.
      if (!isAdminEmail(email)) {
        const billing = await getBillingFresh(p.user_id);
        if (billing.plan !== "pro") { skipped++; continue; }
      }

      const { data: lessons } = await supabase
        .from("session_history")
        .select("created_at")
        .eq("user_id", p.user_id)
        .gte("created_at", new Date(now.getTime() - 60 * DAY).toISOString())
        .order("created_at", { ascending: false });
      const days = new Set((lessons ?? []).map((l) => localParts(new Date(l.created_at), p.timezone).day));
      const today = localParts(now, p.timezone).day;
      if (days.has(today)) { skipped++; continue; }

      let streak = 0;
      for (let i = 1; i < 60; i++) {
        if (days.has(localParts(new Date(now.getTime() - i * DAY), p.timezone).day)) streak++;
        else break;
      }
      const weekAgo = now.getTime() - 7 * DAY;
      const weeklyDone = (lessons ?? []).filter((l) => new Date(l.created_at).getTime() >= weekAgo).length;

      const meta = (account.user.user_metadata ?? {}) as Record<string, unknown>;
      const firstName = typeof meta.first_name === "string" ? meta.first_name : typeof meta.full_name === "string" ? meta.full_name.split(" ")[0] : null;

      await sendLearningReminder({ to: email, name: firstName, streak, weeklyDone, weeklyGoal: p.weekly_goal });
      await supabase.from("user_preferences").update({ last_reminder_at: now.toISOString() }).eq("user_id", p.user_id);
      sent++;
    } catch (err) {
      failures.push(err instanceof Error ? err.message : "unknown error");
    }
  }

  return NextResponse.json({ checked: prefs?.length ?? 0, due: due.length, sent, skipped, failed: failures.length });
}
