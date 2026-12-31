import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { FileText, History, Lock } from "lucide-react";
import { getLessons } from "@/lib/actions/lesson.actions";
import { BASIC_SAVED_TRANSCRIPTS, getEntitlements } from "@/lib/entitlements";
import { formatDate, formatDuration } from "@/lib/format";
import { getSubjectColor, getSubjectIcon, isLightSubject } from "@/lib/utils";
import DeleteLessonButton from "@/components/DeleteLessonButton";

export const metadata: Metadata = { title: "Lesson history" };

const PAGE_SIZE = 20;

async function HistoryContent({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const ent = await getEntitlements();
  if (!ent.userId) redirect("/sign-in?redirect_url=/history");
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const { lessons, total, migrated } = await getLessons(page, PAGE_SIZE);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      {!ent.unlimitedHistory && (
        <div className="surface-card flex flex-wrap items-center justify-between gap-3 p-4 text-sm text-slate-300">
          <p className="flex items-center gap-2">
            <Lock className="size-4 text-cyan-300" aria-hidden="true" />
            Your plan keeps transcripts for {BASIC_SAVED_TRANSCRIPTS} lessons. Core and Pro keep every transcript.
          </p>
          <Link href="/pricing" className="btn-primary">See plans</Link>
        </div>
      )}
      {!migrated && (
        <p className="surface-card p-4 text-sm text-slate-400" role="status">
          Transcripts need the latest database update. Run <code>supabase/migrations/20261231120000_app_features.sql</code> in Supabase to enable them.
        </p>
      )}

      {lessons.length === 0 ? (
        <div className="surface-card flex flex-col items-center gap-3 p-10 text-center">
          <History className="size-8 text-cyan-300" aria-hidden="true" />
          <h2 className="text-xl font-semibold">No lessons yet</h2>
          <p className="max-w-md text-sm text-slate-400">Finish a lesson with any companion and it will show up here with its transcript and recap.</p>
          <Link href="/companions" className="btn-primary mt-2">Find a companion</Link>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {lessons.map((lesson) => {
            const c = lesson.companion;
            return (
              <li key={lesson.id} className="surface-card flex items-center gap-4 p-4 max-sm:flex-col max-sm:items-start">
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <div className="flex size-14 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: getSubjectColor(c?.subject ?? "") }}>
                    <Image src={getSubjectIcon(c?.subject ?? "")} alt="" width={28} height={28} className={isLightSubject(c?.subject ?? "") ? "brightness-0" : "brightness-0 invert"} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-white">{c?.name ?? "Deleted companion"}</p>
                    <p className="truncate text-sm text-slate-400">{c?.topic ?? ""}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatDate(lesson.created_at)} · {formatDuration(lesson.duration_seconds, c?.duration)}
                      {lesson.message_count ? ` · ${lesson.message_count} messages` : ""}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Link href={`/history/${lesson.id}`} className="inline-flex items-center gap-1.5 rounded-[0.8rem] bg-white/5 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/10">
                    <FileText className="size-3.5" aria-hidden="true" />
                    {lesson.has_transcript ? "Transcript & recap" : "Recap"}
                  </Link>
                  <DeleteLessonButton id={lesson.id} />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {pages > 1 && (
        <nav className="flex items-center justify-center gap-3 text-sm" aria-label="Pagination">
          {page > 1 && <Link className="btn-ghost" href={`/history?page=${page - 1}`}>Previous</Link>}
          <span className="text-slate-400">Page {page} of {pages}</span>
          {page < pages && <Link className="btn-ghost" href={`/history?page=${page + 1}`}>Next</Link>}
        </nav>
      )}
    </>
  );
}

export default function HistoryPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  return (
    <main className="flex w-full flex-col gap-6">
      <header>
        <h1 className="text-3xl font-bold sm:text-4xl">Lesson history</h1>
        <p className="mt-2 text-slate-400">Every lesson you finish, with transcripts and recaps.</p>
      </header>
      <Suspense fallback={<div className="surface-card h-40 animate-pulse" aria-busy="true" />}>
        <HistoryContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
