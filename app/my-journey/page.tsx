import Image from "next/image";
import { Suspense } from "react";
import { currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import CompanionsList from "@/components/CompanionsList";
import {
  getBookmarkedCompanions,
  getUserCompanions,
  getUserSessions,
} from "@/lib/actions/companion.actions";

async function JourneyContent() {
  const user = await currentUser();
  if (!user) redirect("/sign-in");

  const [companions, sessionResult, bookmarkResult] = await Promise.all([
    getUserCompanions(user.id),
    getUserSessions(user.id),
    getBookmarkedCompanions(user.id),
  ]);
  const userName = [user.firstName, user.lastName].filter(Boolean).join(" ") || "Student";
  const sessionHistory = sessionResult.sessions;
  const bookmarkedCompanions = bookmarkResult.companions;
  const bookmarkedIds = bookmarkedCompanions.map((companion) => companion.id);

  return (
    <main className="flex w-full flex-col gap-8 min-lg:w-3/4">
      <section className="flex items-center justify-between gap-6 max-lg:flex-col max-lg:items-start">
        <div className="flex items-center gap-4">
          <Image
            src={user.imageUrl || "/images/logo.svg"}
            alt={`${userName} profile`}
            width={110}
            height={110}
            className="rounded-full"
          />
          <div className="flex min-w-0 flex-col gap-2">
            <h1 className="text-2xl font-bold">{userName}</h1>
            <p className="break-all text-sm text-muted-foreground">
              {user.emailAddresses[0]?.emailAddress ?? ""}
            </p>
          </div>
        </div>

        <div className="flex gap-4 max-sm:w-full">
          <div className="flex h-fit flex-col gap-2 rounded-lg border-2 border-black p-3">
            <div className="flex items-center gap-2">
              <Image src="/icons/check.svg" alt="" width={22} height={22} />
              <p className="text-2xl font-bold">{sessionHistory.length}</p>
            </div>
            <div className="text-sm sm:text-base">Lessons completed</div>
          </div>
          <div className="flex h-fit flex-col gap-2 rounded-lg border-2 border-black p-3">
            <div className="flex items-center gap-2">
              <Image src="/icons/cap.svg" alt="" width={22} height={22} />
              <p className="text-2xl font-bold">{companions.length}</p>
            </div>
            <div className="text-sm sm:text-base">Companions created</div>
          </div>
        </div>
      </section>

      {sessionResult.tableUnavailable && (
        <p className="rounded-border bg-white p-4 text-sm text-muted-foreground" role="status">
          Supabase cannot find <code>public.session_history</code> in the active project&apos;s schema cache. Your companions remain available here.
        </p>
      )}
      {bookmarkResult.tableUnavailable && (
        <p className="rounded-border bg-white p-4 text-sm text-muted-foreground" role="status">
          Supabase cannot find <code>public.bookmarks</code> in the active project&apos;s schema cache. Create the bookmarks table and policies to enable saving companions.
        </p>
      )}

      <Accordion multiple className="rounded-border bg-white px-5">
        <AccordionItem value="bookmarks">
          <AccordionTrigger className="text-xl font-bold sm:text-2xl">
            Bookmarked Companions ({bookmarkedCompanions.length})
          </AccordionTrigger>
          <AccordionContent>
            <CompanionsList
              title="Bookmarked Companions"
              companions={bookmarkedCompanions}
              showBookmarks
              bookmarkedIds={bookmarkedIds}
              bookmarksAvailable={!bookmarkResult.tableUnavailable}
            />
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="recent">
          <AccordionTrigger className="text-xl font-bold sm:text-2xl">
            Recent Sessions
          </AccordionTrigger>
          <AccordionContent>
            <CompanionsList
              title="Recent Sessions"
              companions={sessionHistory}
              showBookmarks
              bookmarkedIds={bookmarkedIds}
              bookmarksAvailable={!bookmarkResult.tableUnavailable}
            />
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="companions">
          <AccordionTrigger className="text-xl font-bold sm:text-2xl">
            My Companions ({companions.length})
          </AccordionTrigger>
          <AccordionContent>
            <CompanionsList
              title="My Companions"
              companions={companions}
              showBookmarks
              bookmarkedIds={bookmarkedIds}
              bookmarksAvailable={!bookmarkResult.tableUnavailable}
            />
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </main>
  );
}

export default function MyJourneyPage() {
  return (
    <Suspense fallback={<main aria-busy="true">Loading your journey…</main>}>
      <JourneyContent />
    </Suspense>
  );
}
