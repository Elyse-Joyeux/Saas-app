import { Suspense } from "react";
import { currentUser } from "@clerk/nextjs/server";
import CompanionCard from "@/components/CompanionCard";
import CompanionsList from "@/components/CompanionsList";
import CTA from "@/components/CTA";
import LandingPage from "@/components/marketing/LandingPage";
import { getAllCompanions, getBookmarkedCompanionIds, getRecentSessions } from "@/lib/actions/companion.actions";
import { getSubjectColor } from "@/lib/utils";

async function HomeGate() {
  const user = await currentUser();
  if (!user) return <LandingPage />;
  return <Dashboard />;
}

async function Dashboard() {
  return (
    <main className="flex flex-col gap-8">
      <h1>Dashboard</h1>
      <Suspense fallback={<section className="flex h-72 flex-col gap-4" aria-label="Loading companions"><h2 className="text-xl font-semibold">Popular Companions</h2></section>}>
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

async function PopularCompanions() {
  const [companions, bookmarkState] = await Promise.all([
    getAllCompanions({ limit: 3 }),
    getBookmarkedCompanionIds(),
  ]);
  const bookmarkedIds = new Set(bookmarkState.ids);

  return (
    <section className="flex w-full flex-col gap-4">
      {companions.length === 0 ? (
        <p className="text-muted-foreground">No companions are available yet.</p>
      ) : (
        <div className="companions-grid">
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
      title="Recently completed lessons"
      companions={sessions}
      classNames="w-2/3 max-lg:w-full"
    />
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<main aria-busy="true">Loading Mentoro…</main>}>
      <HomeGate />
    </Suspense>
  );
}
