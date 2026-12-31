import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { CheckCircle2, GraduationCap, History, LineChart, Settings } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import CompanionsList from "@/components/CompanionsList";
import LearningStats from "@/components/LearningStats";
import {
  getBookmarkedCompanions,
  getSessionHistory,
  getUserCompanions,
  getUserSessions,
} from "@/lib/actions/companion.actions";

async function JourneyContent() {
  const user = await currentUser();
  if (!user) redirect("/sign-in");

  const [companions, sessionResult, bookmarkResult, history] = await Promise.all([
    getUserCompanions(user.id),
    getUserSessions(user.id),
    getBookmarkedCompanions(user.id),
    getSessionHistory(),
  ]);
  const userName = [user.firstName, user.lastName].filter(Boolean).join(" ") || "Student";
  const sessionHistory = sessionResult.sessions;
  const bookmarkedCompanions = bookmarkResult.companions;
  const bookmarkedIds = bookmarkedCompanions.map((companion) => companion.id);

  return (
    <main className="flex w-full flex-col gap-8">
      <section className="flex items-center justify-between gap-6 max-lg:flex-col max-lg:items-start">
        <div className="flex items-center gap-4">
          <Image
            src={user.imageUrl || "/images/logo.svg"}
            alt={`${userName} profile`}
            width={88}
            height={88}
            className="size-20 rounded-2xl border-2 border-cyan-300/70 object-cover sm:size-[88px]"
          />
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="text-3xl font-bold">{userName}</h1>
            <p className="break-all text-sm text-slate-400">
              {user.emailAddresses[0]?.emailAddress ?? ""}
            </p>
          </div>
        </div>

        <div className="flex gap-4 max-sm:w-full">
          <div className="flex min-w-40 flex-1 flex-col gap-2 rounded-[1.1rem] border border-[#6b5bff]/70 bg-[#0f1838] p-5">
            <div className="flex items-center gap-2 text-cyan-300">
              <CheckCircle2 className="size-5" aria-hidden="true" />
              <p className="text-2xl font-bold text-white">{sessionHistory.length}</p>
            </div>
            <div className="text-sm text-slate-400">Lessons Completed</div>
          </div>
          <div className="flex min-w-40 flex-1 flex-col gap-2 rounded-[1.1rem] border border-[#00e3fd]/60 bg-[#0f1838] p-5">
            <div className="flex items-center gap-2 text-cyan-300">
              <GraduationCap className="size-5" aria-hidden="true" />
              <p className="text-2xl font-bold text-white">{companions.length}</p>
            </div>
            <div className="text-sm text-slate-400">Companions Created</div>
          </div>
        </div>
      </section>

      <LearningStats sessions={history.sessions} now={new Date()} />

      <nav className="grid gap-3 sm:grid-cols-3" aria-label="Your learning tools">
        {[
          { href: "/history", icon: History, title: "Lesson history", text: "Transcripts and recaps" },
          { href: "/progress", icon: LineChart, title: "Progress", text: "Goals and monthly report" },
          { href: "/settings", icon: Settings, title: "Settings", text: "Preferences and reminders" },
        ].map(({ href, icon: Icon, title, text }) => (
          <Link key={href} href={href} className="surface-card flex items-center gap-3 p-4 transition hover:border-[#6b5bff]/60">
            <Icon className="size-5 text-cyan-300" aria-hidden="true" />
            <span>
              <span className="block font-semibold text-white">{title}</span>
              <span className="block text-xs text-slate-400">{text}</span>
            </span>
          </Link>
        ))}
      </nav>

      {sessionResult.tableUnavailable && (
        <p className="surface-card p-4 text-sm text-muted-foreground" role="status">
          Supabase cannot find <code>public.session_history</code> in the active project&apos;s schema cache. Your companions remain available here.
        </p>
      )}
      {bookmarkResult.tableUnavailable && (
        <p className="surface-card p-4 text-sm text-muted-foreground" role="status">
          Supabase cannot find <code>public.bookmarks</code> in the active project&apos;s schema cache. Create the bookmarks table and policies to enable saving companions.
        </p>
      )}

      <CompanionsList
        title="Completed lessons"
        companions={sessionHistory}
        showBookmarks
        bookmarkedIds={bookmarkedIds}
        bookmarksAvailable={!bookmarkResult.tableUnavailable}
      />

      <Accordion multiple className="surface-card px-5">
        <AccordionItem value="bookmarks">
          <AccordionTrigger className="text-xl font-bold text-white sm:text-2xl">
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
        <AccordionItem value="companions">
          <AccordionTrigger className="text-xl font-bold text-white sm:text-2xl">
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
