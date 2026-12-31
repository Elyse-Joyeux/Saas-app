import Link from "next/link";
import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import CompanionCard from "@/components/CompanionCard";
import SearchInput from "@/components/SearchInput";
import SubjectFilter from "@/components/SubjectFilter";
import { getSubjectColor } from "@/lib/utils";
import { createSupabaseClient } from "@/lib/supabase";
import { getBookmarkedCompanionIds } from "@/lib/actions/companion.actions";

type Companion = {
  id: string;
  name: string;
  subject: string;
  topic: string;
  duration: number;
};

async function CompanionLibrary({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string; subject?: string }>;
}) {
  const [{ topic, subject }, { userId }] = await Promise.all([searchParams, auth()]);

  if (!userId) {
    return (
      <p className="text-muted-foreground">
        <Link className="text-cyan-300 underline" href="/sign-in">Sign in</Link> to view your saved companions.
      </p>
    );
  }

  const [supabase, bookmarkState] = await Promise.all([
    createSupabaseClient(),
    getBookmarkedCompanionIds(),
  ]);
  const { data, error } = await supabase
    .from("companions")
    .select("id, name, subject, topic, duration")
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <p role="alert" className="text-destructive">
        Could not load companions: {error.message}
      </p>
    );
  }

  const topicQuery = topic?.trim().toLowerCase();
  const subjectQuery = subject?.trim().toLowerCase();
  const allCompanions = (data ?? []) as Companion[];
  const companions = allCompanions.filter((companion) => {
    const matchesTopic =
      !topicQuery ||
      companion.topic.toLowerCase().includes(topicQuery) ||
      companion.name.toLowerCase().includes(topicQuery);
    const matchesSubject = !subjectQuery || companion.subject.toLowerCase().includes(subjectQuery);
    return matchesTopic && matchesSubject;
  });
  const bookmarkedIds = new Set(bookmarkState.ids);

  if (allCompanions.length === 0) {
    return (
      <p className="text-muted-foreground">
        You have not saved any companions yet. Create one to get started.
      </p>
    );
  }

  if (companions.length === 0) {
    return <p className="text-muted-foreground">No companions match this search.</p>;
  }

  return (
    <>
      <section className="companions-grid" aria-label="Saved companions">
        {companions.map((companion) => (
          <CompanionCard
            key={companion.id}
            {...companion}
            color={getSubjectColor(companion.subject) ?? "#7C3AED"}
            bookmarked={bookmarkedIds.has(companion.id)}
            bookmarksAvailable={!bookmarkState.tableUnavailable}
          />
        ))}
      </section>
      {bookmarkState.tableUnavailable && (
        <p className="mt-4 text-sm text-muted-foreground" role="status">
          Bookmarks are unavailable until the Supabase bookmarks table is created.
        </p>
      )}
    </>
  );
}

export default function CompanionsPage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string; subject?: string }>;
}) {
  return (
    <main>
      <div className="flex w-full flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1>Companion Library</h1>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
          <Suspense fallback={<div className="h-11 w-full sm:w-64" aria-hidden="true" />}>
            <SearchInput />
          </Suspense>
          <Suspense fallback={<div className="h-11 w-40" aria-hidden="true" />}>
            <SubjectFilter />
          </Suspense>
        </div>
      </div>
      <Suspense fallback={<p className="text-muted-foreground">Loading companions…</p>}>
        <CompanionLibrary searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
