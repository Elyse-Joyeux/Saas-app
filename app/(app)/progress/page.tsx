import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ArrowDownRight, ArrowUpRight, CalendarCheck, Clock, Lock, Target, TrendingUp } from "lucide-react";
import { getEntitlements } from "@/lib/entitlements";
import { getPreferences } from "@/lib/actions/preferences.actions";
import { getProgressSessions, type ProgressSession } from "@/lib/progress";
import { getSubjectColor } from "@/lib/utils";

export const metadata: Metadata = { title: "Progress" };

const DAY = 86_400_000;

function startOfWeek(d: Date) {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = (x.getUTCDay() + 6) % 7; // Monday = 0
  return new Date(x.getTime() - day * DAY);
}

function summarize(sessions: ProgressSession[]) {
  return { lessons: sessions.length, minutes: sessions.reduce((s, x) => s + x.minutes, 0) };
}

function Delta({ now, before }: { now: number; before: number }) {
  if (before === 0 && now === 0) return <span className="text-xs text-slate-500">No change</span>;
  if (before === 0) return <span className="text-xs text-emerald-300">New this month</span>;
  const pct = Math.round(((now - before) / before) * 100);
  const up = pct >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs ${up ? "text-emerald-300" : "text-amber-300"}`}>
      <Icon className="size-3.5" aria-hidden="true" />
      {Math.abs(pct)}% vs last month
    </span>
  );
}

function Locked({ title, plan }: { title: string; plan: string }) {
  return (
    <div className="surface-card flex flex-col items-center gap-3 p-8 text-center">
      <Lock className="size-6 text-cyan-300" aria-hidden="true" />
      <h2 className="font-semibold">{title}</h2>
      <p className="max-w-sm text-sm text-slate-400">Included with {plan}.</p>
      <Link href="/pricing" className="btn-primary">See plans</Link>
    </div>
  );
}

async function ProgressContent() {
  const ent = await getEntitlements();
  if (!ent.userId) redirect("/sign-in?redirect_url=/progress");
  const [{ sessions, available }, { prefs }] = await Promise.all([getProgressSessions(), getPreferences()]);

  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const lastMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const thisMonth = summarize(sessions.filter((s) => new Date(s.created_at) >= monthStart));
  const lastMonth = summarize(sessions.filter((s) => { const d = new Date(s.created_at); return d >= lastMonthStart && d < monthStart; }));

  const weekStart = startOfWeek(now);
  const thisWeek = sessions.filter((s) => new Date(s.created_at) >= weekStart).length;
  const goalPct = Math.min(100, Math.round((thisWeek / Math.max(1, prefs.weekly_goal)) * 100));

  const weeks = Array.from({ length: 12 }, (_, i) => {
    const start = new Date(weekStart.getTime() - (11 - i) * 7 * DAY);
    const end = new Date(start.getTime() + 7 * DAY);
    const inWeek = sessions.filter((s) => { const d = new Date(s.created_at); return d >= start && d < end; });
    return { label: start.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }), ...summarize(inWeek) };
  });
  const maxWeek = Math.max(1, ...weeks.map((w) => w.minutes));

  const bySubject = new Map<string, { lessons: number; minutes: number }>();
  for (const s of sessions) {
    const cur = bySubject.get(s.subject) ?? { lessons: 0, minutes: 0 };
    bySubject.set(s.subject, { lessons: cur.lessons + 1, minutes: cur.minutes + s.minutes });
  }
  const subjects = [...bySubject.entries()].sort((a, b) => b[1].minutes - a[1].minutes);
  const maxSubject = Math.max(1, ...subjects.map(([, v]) => v.minutes));

  const activeDays = new Set(sessions.filter((s) => new Date(s.created_at) >= monthStart).map((s) => s.created_at.slice(0, 10))).size;
  const monthName = now.toLocaleDateString("en-US", { month: "long", timeZone: "UTC" });

  return (
    <>
      {!available && (
        <p className="surface-card p-4 text-sm text-slate-400" role="status">Lesson history is unavailable right now, so progress can&apos;t be calculated.</p>
      )}

      <section className="surface-card p-5" aria-label="Weekly goal">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Target className="size-5 text-cyan-300" aria-hidden="true" />
            <h2 className="font-semibold">Weekly goal</h2>
          </div>
          <Link href="/settings" className="text-xs text-slate-400 underline hover:text-white">Change goal</Link>
        </div>
        <p className="mt-3 text-2xl font-bold">{thisWeek} <span className="text-base font-normal text-slate-400">of {prefs.weekly_goal} lessons this week</span></p>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={goalPct} aria-valuemin={0} aria-valuemax={100} aria-label="Weekly goal progress">
          <div className="h-full rounded-full bg-linear-to-r from-[#6b5bff] to-[#00e3fd]" style={{ width: `${goalPct}%` }} />
        </div>
        <p className="mt-2 text-xs text-slate-400">{goalPct >= 100 ? "Goal reached. Nice work!" : `${prefs.weekly_goal - thisWeek} more to hit your goal.`}</p>
      </section>

      {ent.progressReport ? (
        <section aria-label={`${monthName} report`} className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold">{monthName} report</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="surface-card p-4">
              <CalendarCheck className="size-5 text-cyan-300" aria-hidden="true" />
              <p className="mt-2 text-2xl font-bold">{thisMonth.lessons}</p>
              <p className="text-xs text-slate-400">Lessons</p>
              <Delta now={thisMonth.lessons} before={lastMonth.lessons} />
            </div>
            <div className="surface-card p-4">
              <Clock className="size-5 text-cyan-300" aria-hidden="true" />
              <p className="mt-2 text-2xl font-bold">{thisMonth.minutes} min</p>
              <p className="text-xs text-slate-400">Time learning</p>
              <Delta now={thisMonth.minutes} before={lastMonth.minutes} />
            </div>
            <div className="surface-card p-4">
              <TrendingUp className="size-5 text-cyan-300" aria-hidden="true" />
              <p className="mt-2 text-2xl font-bold">{activeDays}</p>
              <p className="text-xs text-slate-400">Active days this month</p>
            </div>
          </div>
        </section>
      ) : (
        <Locked title="Monthly progress report" plan="Core Learner and Pro Companion" />
      )}

      {ent.dashboard ? (
        <section className="grid gap-4 lg:grid-cols-2" aria-label="Performance dashboard">
          <div className="surface-card p-5">
            <h2 className="font-semibold">Minutes per week</h2>
            <ol className="mt-4 flex h-40 items-end gap-1.5" aria-label="Minutes learned per week, last 12 weeks">
              {weeks.map((w) => (
                <li key={w.label} className="flex flex-1 flex-col items-center gap-1">
                  <span className="sr-only">Week of {w.label}: {w.minutes} minutes, {w.lessons} lessons</span>
                  <span aria-hidden="true" className={w.minutes ? "w-full rounded-md bg-linear-to-t from-[#6b5bff] to-[#00e3fd]" : "w-full rounded-md bg-white/5"} style={{ height: `${Math.max(6, (w.minutes / maxWeek) * 136)}px` }} />
                </li>
              ))}
            </ol>
            <div className="mt-2 flex justify-between text-[0.7rem] text-slate-500" aria-hidden="true">
              <span>{weeks[0].label}</span><span>This week</span>
            </div>
          </div>
          <div className="surface-card p-5">
            <h2 className="font-semibold">Time by subject</h2>
            {subjects.length === 0 ? (
              <p className="mt-4 text-sm text-slate-400">Finish a lesson to see your subject mix.</p>
            ) : (
              <ul className="mt-4 flex flex-col gap-3">
                {subjects.map(([subject, v]) => (
                  <li key={subject}>
                    <div className="flex justify-between text-sm">
                      <span className="capitalize">{subject}</span>
                      <span className="text-slate-400">{v.minutes} min · {v.lessons} lesson{v.lessons === 1 ? "" : "s"}</span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full" style={{ width: `${(v.minutes / maxSubject) * 100}%`, backgroundColor: getSubjectColor(subject) }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      ) : (
        <Locked title="Full performance dashboard" plan="Pro Companion" />
      )}
    </>
  );
}

export default function ProgressPage() {
  return (
    <main className="flex w-full flex-col gap-6">
      <header>
        <h1 className="text-3xl font-bold sm:text-4xl">Progress</h1>
        <p className="mt-2 text-slate-400">Goals, monthly reports and trends from your lessons.</p>
      </header>
      <Suspense fallback={<div className="surface-card h-60 animate-pulse" aria-busy="true" />}>
        <ProgressContent />
      </Suspense>
    </main>
  );
}
