import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { currentUser } from "@clerk/nextjs/server";
import CompanionCard from "@/components/CompanionCard";
import CompanionsList from "@/components/CompanionsList";
import CTA from "@/components/CTA";
import { getAllCompanions, getBookmarkedCompanionIds, getRecentSessions } from "@/lib/actions/companion.actions";
import { getSubjectColor } from "@/lib/utils";

async function HomeProfile() {
  const user = await currentUser();

  if (!user) {
    return (
      <section className="rounded-border flex items-center justify-between gap-4 bg-white p-5 max-sm:flex-col max-sm:items-start">
        <div>
          <h2 className="text-2xl font-bold">Welcome to Mentoro</h2>
          <p className="text-muted-foreground">Sign in to view your profile and learning journey.</p>
        </div>
        <Link href="/sign-in" className="btn-primary">Sign in</Link>
      </section>
    );
  }

  const name = [user.firstName, user.lastName].filter(Boolean).join(" ") || "Student";

  return (
    <section className="rounded-border flex items-center justify-between gap-4 bg-white p-5 max-sm:flex-col max-sm:items-start">
      <div className="flex items-center gap-4">
        <Image
          src={user.imageUrl || "/images/logo.svg"}
          alt={`${name} profile`}
          width={72}
          height={72}
          className="rounded-full"
        />
        <div className="min-w-0">
          <h2 className="text-2xl font-bold">Welcome back, {user.firstName || "Student"}</h2>
          <p className="break-all text-sm text-muted-foreground">
            {user.emailAddresses[0]?.emailAddress ?? "Ready for your next lesson?"}
          </p>
        </div>
      </div>
      <Link href="/my-journey" className="btn-primary">View My Journey</Link>
    </section>
  );
}

async function PopularCompanions() {
  const [companions, bookmarkState] = await Promise.all([
    getAllCompanions({ limit: 3 }),
    getBookmarkedCompanionIds(),
  ]);
  const bookmarkedIds = new Set(bookmarkState.ids);

  return (
    <section className="flex w-full flex-col gap-4">
      <h1>Popular Companions</h1>
      {companions.length === 0 ? (
        <p className="text-muted-foreground">No companions are available yet.</p>
      ) : (
        <div className="home-section">
          {companions.map((companion) => (
            <CompanionCard
              key={companion.id}
              {...companion}
              color={getSubjectColor(companion.subject)}
              bookmarked={bookmarkedIds.has(companion.id)}
              bookmarksAvailable={!bookmarkState.tableUnavailable}
            />
          ))}
        </div>
      )}
      {bookmarkState.tableUnavailable && (
        <p className="text-sm text-muted-foreground" role="status">
          Bookmarks are unavailable until the Supabase bookmarks table is created.
        </p>
      )}
    </section>
  );
}

async function RecentSessions() {
  const sessions = await getRecentSessions(10);
  return (
    <CompanionsList
      title="Recently completed sessions"
      companions={sessions}
      classNames="w-2/3 max-lg:w-full"
    />
  );
}

export default function HomePage() {
  return (
    <main className="flex flex-col gap-10">
      <Suspense fallback={<section className="rounded-border h-28 animate-pulse bg-white" aria-label="Loading profile" />}>
        <HomeProfile />
      </Suspense>

      <Suspense fallback={<section className="flex h-72 flex-col gap-4" aria-label="Loading companions"><h1>Popular Companions</h1></section>}>
        <PopularCompanions />
      </Suspense>

      <section className="home-section">
        <Suspense fallback={<div className="companion-list h-64 w-2/3 animate-pulse max-lg:w-full" aria-label="Loading recent sessions" />}>
          <RecentSessions />
        </Suspense>
        <CTA />
      </section>
    </main>
  );
}
