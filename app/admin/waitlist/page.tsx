import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { Download, Mail, Search, UserMinus, Users, CalendarClock, TrendingUp } from "lucide-react";
import { getAdminEmail } from "@/lib/admin";
import { getWaitlistPage, getWaitlistStats } from "@/lib/waitlist-admin";
import { getLaunchDate, isWaitlistGateActive } from "@/lib/launch";
import { isEmailConfigured } from "@/lib/email";

type SearchParams = Promise<{ q?: string; page?: string }>;

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
}

async function AdminWaitlist({ searchParams }: { searchParams: SearchParams }) {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in?redirect_url=/admin/waitlist");

  const adminEmail = await getAdminEmail();
  if (!adminEmail) {
    return (
      <main className="items-center justify-center text-center">
        <div className="surface-card max-w-md p-8">
          <h1 className="text-2xl">No access</h1>
          <p className="mt-2 text-slate-400">
            This page is for the Mentoro team. Ask an owner to add your verified email to <code>ADMIN_EMAILS</code>.
          </p>
        </div>
      </main>
    );
  }

  const { q = "", page: pageParam = "1" } = await searchParams;
  const page = Math.max(1, Number.parseInt(pageParam, 10) || 1);
  const [list, stats] = await Promise.all([getWaitlistPage({ q, page }), getWaitlistStats()]);

  if (!list.configured || !stats) {
    return (
      <main>
        <h1>Waitlist</h1>
        <div className="surface-card p-6 text-slate-300">
          <p className="font-semibold text-white">Supabase service role key is missing.</p>
          <p className="mt-2 text-sm text-slate-400">
            Add <code>SUPABASE_SERVICE_ROLE_KEY</code> to your environment variables (Supabase dashboard → Project
            Settings → API keys → secret / service_role) and redeploy. See SETUP.md.
          </p>
        </div>
      </main>
    );
  }

  const totalPages = Math.max(1, Math.ceil(list.total / list.pageSize));
  const launch = getLaunchDate();
  const cards = [
    { label: "Total signups", value: stats.total, icon: Users },
    { label: "Last 24 hours", value: stats.lastDay, icon: TrendingUp },
    { label: "Last 7 days", value: stats.lastWeek, icon: CalendarClock },
    { label: "Confirmation emails sent", value: stats.emailed, icon: Mail },
    { label: "Unsubscribed", value: stats.unsubscribed, icon: UserMinus },
  ];
  const pageHref = (target: number) => `/admin/waitlist?${new URLSearchParams({ ...(q ? { q } : {}), page: String(target) })}`;

  return (
    <main>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1>Waitlist</h1>
          <p className="mt-1 text-sm text-slate-400">
            Signed in as {adminEmail}. Launch {launch.toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" })} ·
            gate {isWaitlistGateActive() ? "on" : "off"} · email {isEmailConfigured() ? "configured" : "not configured"}
          </p>
        </div>
        <a href="/admin/waitlist/export" className="btn-primary h-11" download>
          <Download className="size-4" aria-hidden="true" />
          Export CSV
        </a>
      </div>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-5" aria-label="Waitlist stats">
        {cards.map(({ label, value, icon: Icon }) => (
          <div key={label} className="surface-card p-4">
            <Icon className="size-5 text-cyan-300" aria-hidden="true" />
            <p className="mt-2 text-2xl font-bold text-white tabular-nums">{value.toLocaleString("en-US")}</p>
            <p className="text-xs text-slate-400">{label}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="surface-card p-5">
          <h2 className="font-semibold text-white">Who signed up</h2>
          <ul className="mt-3 flex flex-col gap-2 text-sm">
            {stats.roles.length === 0 && <li className="text-slate-400">No signups yet.</li>}
            {stats.roles.map(([role, count]) => (
              <li key={role} className="flex items-center gap-3">
                <span className="w-28 shrink-0 capitalize text-slate-300">{role}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/5">
                  <span
                    className="block h-full rounded-full bg-linear-to-r from-[#6b5bff] to-[#00e3fd]"
                    style={{ width: `${Math.round((count / Math.max(1, stats.total)) * 100)}%` }}
                  />
                </span>
                <span className="w-10 text-right text-slate-400 tabular-nums">{count}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="surface-card p-5">
          <h2 className="font-semibold text-white">Top referrers</h2>
          <ul className="mt-3 flex flex-col gap-2 text-sm">
            {stats.topReferrers.length === 0 && <li className="text-slate-400">No referrals yet.</li>}
            {stats.topReferrers.map((ref) => (
              <li key={ref.code} className="flex items-center justify-between gap-3">
                <span className="truncate text-slate-300">{ref.email}</span>
                <span className="text-slate-400 tabular-nums">{ref.count} invited</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="companion-list flex flex-col gap-4" aria-labelledby="signups-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="signups-heading" className="text-xl font-bold text-white">
            Signups {q ? `matching “${q}”` : ""} <span className="text-slate-400">({list.total.toLocaleString("en-US")})</span>
          </h2>
          <form action="/admin/waitlist" className="relative w-full sm:w-72" role="search">
            <label htmlFor="admin-search" className="sr-only">
              Search by email or name
            </label>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
            <input id="admin-search" name="q" defaultValue={q} placeholder="Search email or name" className="input pl-9" />
          </form>
        </div>
        {"error" in list && list.error && (
          <p role="alert" className="text-sm text-rose-300">
            {list.error}. Did you run the Supabase migrations in supabase/migrations?
          </p>
        )}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-white/10 text-xs text-slate-400">
              <tr>
                <th scope="col" className="py-3 pr-4 font-medium">Email</th>
                <th scope="col" className="py-3 pr-4 font-medium">Name</th>
                <th scope="col" className="py-3 pr-4 font-medium">Role</th>
                <th scope="col" className="py-3 pr-4 font-medium">Source</th>
                <th scope="col" className="py-3 pr-4 font-medium">Status</th>
                <th scope="col" className="py-3 pr-4 font-medium">Email sent</th>
                <th scope="col" className="py-3 font-medium">Joined (UTC)</th>
              </tr>
            </thead>
            <tbody>
              {list.rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No signups {q ? "match that search" : "yet"}.
                  </td>
                </tr>
              )}
              {list.rows.map((row) => (
                <tr key={row.id} className="border-b border-white/5">
                  <td className="py-3 pr-4 font-medium text-white">{row.email}</td>
                  <td className="py-3 pr-4 text-slate-300">{row.name ?? "—"}</td>
                  <td className="py-3 pr-4 capitalize text-slate-300">{row.role ?? "—"}</td>
                  <td className="py-3 pr-4 text-slate-400">
                    {row.source}
                    {row.referred_by ? ` · ref ${row.referred_by}` : ""}
                    {row.utm_source ? ` · ${row.utm_source}` : ""}
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className={
                        row.status === "unsubscribed"
                          ? "rounded-full bg-rose-500/15 px-2 py-0.5 text-xs text-rose-300"
                          : "rounded-full bg-cyan-400/15 px-2 py-0.5 text-xs text-cyan-200"
                      }
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-slate-400">{row.confirmation_sent_at ? "Yes" : "No"}</td>
                  <td className="py-3 text-slate-400">{formatDate(row.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <nav className="flex items-center justify-between text-sm" aria-label="Pagination">
            {page > 1 ? (
              <Link className="btn-ghost h-10" href={pageHref(page - 1)}>
                Previous
              </Link>
            ) : (
              <span />
            )}
            <span className="text-slate-400">
              Page {page} of {totalPages}
            </span>
            {page < totalPages ? (
              <Link className="btn-ghost h-10" href={pageHref(page + 1)}>
                Next
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}
      </section>
    </main>
  );
}

export default function AdminWaitlistPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<main aria-busy="true">Loading waitlist…</main>}>
      <AdminWaitlist searchParams={searchParams} />
    </Suspense>
  );
}
