import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Bug, Heart, Lightbulb, MessageSquare, Sparkles, Star } from "lucide-react";
import { auth } from "@/lib/auth";
import { getAdminEmail } from "@/lib/admin";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { updateFeedbackStatus } from "@/lib/actions/feedback.actions";
import {
  FEEDBACK_KIND_LABELS,
  FEEDBACK_KINDS,
  FEEDBACK_STATUS_LABELS,
  FEEDBACK_STATUSES,
  type FeedbackKind,
  type FeedbackStatus,
} from "@/lib/feedback";
import { cn } from "@/lib/utils";

type SearchParams = Promise<{ kind?: string; status?: string }>;

type Row = {
  id: string;
  created_at: string;
  email: string | null;
  name: string | null;
  kind: FeedbackKind;
  title: string;
  message: string;
  rating: number | null;
  page_url: string | null;
  plan: string | null;
  status: FeedbackStatus;
  screenshot_path?: string | null;
};

const ICONS: Record<FeedbackKind, typeof Bug> = { bug: Bug, improvement: Sparkles, feature: Lightbulb, praise: Heart, other: MessageSquare };

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }) + " UTC";
}

function filterHref(current: { kind?: string; status?: string }, change: { kind?: string; status?: string }) {
  const next = { ...current, ...change };
  const qs = new URLSearchParams(Object.entries(next).filter(([, v]) => v) as [string, string][]).toString();
  return `/admin/feedback${qs ? `?${qs}` : ""}`;
}

async function Inbox({ searchParams }: { searchParams: SearchParams }) {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in?redirect_url=/admin/feedback");
  if (!(await getAdminEmail())) {
    return (
      <main className="items-center justify-center text-center">
        <div className="surface-card max-w-md p-8">
          <h1 className="text-2xl">No access</h1>
          <p className="mt-2 text-slate-400">This page is for the Mentoro team.</p>
        </div>
      </main>
    );
  }

  const params = await searchParams;
  const kind = (FEEDBACK_KINDS as readonly string[]).includes(params.kind ?? "") ? params.kind : undefined;
  const status = (FEEDBACK_STATUSES as readonly string[]).includes(params.status ?? "") ? params.status : undefined;

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return (
      <main>
        <h1>Feedback</h1>
        <p className="surface-card p-6 text-slate-300">Add <code>SUPABASE_SERVICE_ROLE_KEY</code> to see feedback.</p>
      </main>
    );
  }

  const baseColumns = "id, created_at, email, name, kind, title, message, rating, page_url, plan, status";
  const list = (columns: string) => {
    let query = supabase.from("feedback").select(columns).order("created_at", { ascending: false }).limit(200);
    if (kind) query = query.eq("kind", kind);
    if (status) query = query.eq("status", status);
    return query;
  };

  const [first, counts] = await Promise.all([
    list(`${baseColumns}, screenshot_path`),
    supabase.from("feedback").select("kind, status, rating"),
  ]);
  let { data, error } = first;
  // Screenshot migration not run yet: list without screenshots.
  if (error && (error.code === "42703" || error.code === "PGRST204")) ({ data, error } = await list(baseColumns));

  if (error) {
    return (
      <main>
        <h1>Feedback</h1>
        <div className="surface-card p-6 text-slate-300">
          <p className="font-semibold text-white">The feedback table isn&apos;t set up yet.</p>
          <p className="mt-2 text-sm text-slate-400">
            Run <code>supabase/migrations/20270101090000_feedback.sql</code> in the Supabase SQL editor, then reload.
          </p>
        </div>
      </main>
    );
  }

  const all = counts.data ?? [];
  const openCount = all.filter((r) => r.status === "new").length;
  const bugs = all.filter((r) => r.kind === "bug" && r.status !== "done" && r.status !== "wont_fix").length;
  const ratings = all.map((r) => r.rating).filter((r): r is number => typeof r === "number");
  const avg = ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) : "—";
  const rows = (data ?? []) as unknown as Row[];

  // Short-lived links to private screenshots (1 hour).
  const paths = rows.map((r) => r.screenshot_path).filter((p): p is string => Boolean(p));
  const shots = new Map<string, string>();
  if (paths.length) {
    const { data: signed } = await supabase.storage.from("feedback-screenshots").createSignedUrls(paths, 3600);
    for (const s of signed ?? []) if (s.path && s.signedUrl) shots.set(s.path, s.signedUrl);
  }

  return (
    <main className="gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1>Feedback</h1>
          <p className="text-slate-400">Bug reports, ideas and praise from learners.</p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        {[
          { label: "Total", value: all.length },
          { label: "New", value: openCount },
          { label: "Open bugs", value: bugs },
          { label: "Avg rating", value: avg },
        ].map((c) => (
          <div key={c.label} className="surface-card p-4">
            <p className="text-xs text-slate-400">{c.label}</p>
            <p className="text-2xl font-bold">{c.value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2 text-sm">
        <div className="flex flex-wrap gap-2">
          <Link href={filterHref(params, { kind: undefined })} className={cn("btn-ghost h-9", !kind && "border-cyan-300/60")}>All types</Link>
          {FEEDBACK_KINDS.map((k) => (
            <Link key={k} href={filterHref(params, { kind: k })} className={cn("btn-ghost h-9", kind === k && "border-cyan-300/60")}>
              {FEEDBACK_KIND_LABELS[k]}
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={filterHref(params, { status: undefined })} className={cn("btn-ghost h-9", !status && "border-cyan-300/60")}>Any status</Link>
          {FEEDBACK_STATUSES.map((s) => (
            <Link key={s} href={filterHref(params, { status: s })} className={cn("btn-ghost h-9", status === s && "border-cyan-300/60")}>
              {FEEDBACK_STATUS_LABELS[s]}
            </Link>
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="surface-card p-6 text-center text-slate-400">No feedback here yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((r) => {
            const Icon = ICONS[r.kind] ?? MessageSquare;
            return (
              <li key={r.id} className="surface-card flex flex-col gap-3 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <Icon className={cn("mt-1 size-5 shrink-0", r.kind === "bug" ? "text-red-300" : "text-cyan-300")} aria-hidden="true" />
                    <div>
                      <p className="font-semibold text-white">{r.title}</p>
                      <p className="text-xs text-slate-400">
                        {FEEDBACK_KIND_LABELS[r.kind]} · {formatDate(r.created_at)} · {r.email ? `${r.name ?? ""} ${r.email}`.trim() : "Anonymous"}
                        {r.plan ? ` · ${r.plan}` : ""}
                      </p>
                    </div>
                  </div>
                  <form action={updateFeedbackStatus} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={r.id} />
                    <select name="status" defaultValue={r.status} className="input h-9 rounded-lg border border-white/10 bg-[#040a28] px-2 text-xs" aria-label="Status">
                      {FEEDBACK_STATUSES.map((s) => <option key={s} value={s}>{FEEDBACK_STATUS_LABELS[s]}</option>)}
                    </select>
                    <button type="submit" className="btn-ghost h-9 text-xs">Save</button>
                  </form>
                </div>
                <p className="whitespace-pre-wrap text-sm text-slate-200">{r.message}</p>
                {r.screenshot_path && shots.get(r.screenshot_path) && (
                  <a href={shots.get(r.screenshot_path)} target="_blank" rel="noopener noreferrer" className="w-fit">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={shots.get(r.screenshot_path)} alt={`Screenshot for ${r.title}`} className="max-h-56 rounded-[0.8rem] border border-white/10" />
                  </a>
                )}
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                  {r.rating ? (
                    <span className="inline-flex items-center gap-1"><Star className="size-3.5 fill-cyan-300 text-cyan-300" aria-hidden="true" /> {r.rating}/5</span>
                  ) : null}
                  {r.page_url && <span>Page: <code>{r.page_url}</code></span>}
                  {r.email && <a href={`mailto:${r.email}?subject=${encodeURIComponent(`Re: ${r.title}`)}`} className="text-cyan-300 underline">Reply by email</a>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}

export default function AdminFeedbackPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<main><h1>Feedback</h1><div className="h-64 animate-pulse rounded-xl bg-white/5" /></main>}>
      <Inbox searchParams={searchParams} />
    </Suspense>
  );
}
