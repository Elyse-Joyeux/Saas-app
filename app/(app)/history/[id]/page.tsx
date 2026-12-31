import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Clock, MessageSquare, Repeat } from "lucide-react";
import { auth } from "@clerk/nextjs/server";
import { getLesson } from "@/lib/actions/lesson.actions";
import { formatDate, formatDuration } from "@/lib/format";
import DeleteLessonButton from "@/components/DeleteLessonButton";

export const metadata: Metadata = { title: "Lesson recap" };

const STOP = new Set("the a an and or but of to in on for with is are was were be been it this that you your i me my we our they them as at by from so if not do does did have has had can could will would should just like what how why when where which there their about into than then also very really yeah okay ok sure let's lets".split(" "));

function keyTerms(lines: { content: string }[], max = 8) {
  const counts = new Map<string, number>();
  for (const line of lines) {
    for (const word of line.content.toLowerCase().match(/[a-z][a-z'-]{3,}/g) ?? []) {
      if (!STOP.has(word)) counts.set(word, (counts.get(word) ?? 0) + 1);
    }
  }
  return [...counts.entries()].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, max).map(([w]) => w);
}

async function LessonContent({ params }: { params: Promise<{ id: string }> }) {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in?redirect_url=/history");
  const { id } = await params;
  const lesson = await getLesson(id);
  if (!lesson) notFound();

  const c = lesson.companion;
  const userLines = lesson.transcript.filter((l) => l.role === "user");
  const tutorLines = lesson.transcript.filter((l) => l.role === "assistant");
  const terms = keyTerms(lesson.transcript);
  const questions = userLines.filter((l) => l.content.trim().endsWith("?")).slice(0, 5);

  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/history" className="mb-3 inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white">
            <ArrowLeft className="size-4" aria-hidden="true" /> Lesson history
          </Link>
          <h1 className="text-3xl font-bold">{c?.name ?? "Lesson"}</h1>
          <p className="mt-1 text-slate-400">{c ? `${c.subject} · ${c.topic}` : ""}</p>
          <p className="mt-1 text-xs text-slate-500">{formatDate(lesson.created_at)}</p>
        </div>
        <div className="flex items-center gap-2">
          {c && (
            <Link href={`/companions/${c.id}`} className="btn-primary">
              <Repeat className="size-4" aria-hidden="true" /> Continue learning
            </Link>
          )}
          <DeleteLessonButton id={lesson.id} redirectTo="/history" />
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-3" aria-label="Recap">
        <div className="surface-card p-4">
          <Clock className="size-5 text-cyan-300" aria-hidden="true" />
          <p className="mt-2 text-xl font-bold">{formatDuration(lesson.duration_seconds, c?.duration)}</p>
          <p className="text-xs text-slate-400">Lesson length</p>
        </div>
        <div className="surface-card p-4">
          <MessageSquare className="size-5 text-cyan-300" aria-hidden="true" />
          <p className="mt-2 text-xl font-bold">{userLines.length} / {tutorLines.length}</p>
          <p className="text-xs text-slate-400">Your turns / tutor turns</p>
        </div>
        <div className="surface-card p-4">
          <p className="text-xs text-slate-400">Key terms</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {terms.length ? terms.map((t) => (
              <span key={t} className="rounded-full bg-[#6b5bff]/20 px-2.5 py-1 text-xs text-white">{t}</span>
            )) : <span className="text-sm text-slate-500">Not enough transcript yet</span>}
          </div>
        </div>
      </section>

      {questions.length > 0 && (
        <section className="surface-card p-5">
          <h2 className="font-semibold">Questions you asked</h2>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-300">
            {questions.map((q, i) => <li key={i}>{q.content}</li>)}
          </ul>
        </section>
      )}

      <section className="surface-card p-5">
        <h2 className="font-semibold">Transcript</h2>
        {lesson.transcript.length === 0 ? (
          <p className="mt-3 text-sm text-slate-400">
            No transcript was stored for this lesson. Basic keeps transcripts for 3 lessons; <Link href="/pricing" className="text-cyan-300 underline">Core and Pro</Link> keep them all.
          </p>
        ) : (
          <ol className="mt-4 flex flex-col gap-3">
            {lesson.transcript.map((line, i) => (
              <li key={i} className={line.role === "user" ? "ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-[#6b5bff]/25 px-4 py-2 text-sm" : "max-w-[85%] rounded-2xl rounded-bl-sm bg-white/5 px-4 py-2 text-sm"}>
                <span className="mb-0.5 block text-[0.7rem] uppercase tracking-wide text-slate-400">{line.role === "user" ? "You" : c?.name ?? "Tutor"}</span>
                {line.content}
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}

export default function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="flex w-full flex-col gap-6">
      <Suspense fallback={<div className="surface-card h-60 animate-pulse" aria-busy="true" />}>
        <LessonContent params={params} />
      </Suspense>
    </main>
  );
}
