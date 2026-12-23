import Link from "next/link";
import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import CompanionCard from "@/components/CompanionCard";
import { getSubjectColor } from "@/lib/utils";
import { createSupabaseClient } from "@/lib/supabase";

type Companion = {
  id: string;
  name: string;
  subject: string;
  topic: string;
  duration: number;
};

async function CompanionLibrary() {
  const { userId } = await auth();

  if (!userId) {
    return (
      <p className="text-muted-foreground">
        <Link className="underline" href="/sign-in">Sign in</Link> to view your saved companions.
      </p>
    );
  }

  const supabase = createSupabaseClient();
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

  const companions = (data ?? []) as Companion[];

  if (companions.length === 0) {
    return (
      <p className="text-muted-foreground">
        You have not saved any companions yet. Create one to get started.
      </p>
    );
  }

  return (
    <section className="companions-grid" aria-label="Saved companions">
      {companions.map((companion) => (
        <CompanionCard
          key={companion.id}
          {...companion}
          color={getSubjectColor(companion.subject) ?? "#E5D0FF"}
        />
      ))}
    </section>
  );
}

export default function CompanionsPage() {
  return (
    <main>
      <div className="flex w-full items-center justify-between gap-4">
        <h1>Your Companions</h1>
        <Link href="/companions/new" className="btn-primary">Create companion</Link>
      </div>
      <Suspense fallback={<p className="text-muted-foreground">Loading companions…</p>}>
        <CompanionLibrary />
      </Suspense>
    </main>
  );
}
