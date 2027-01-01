import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import SiteFooter from "@/components/marketing/SiteFooter";
import FeedbackForm from "@/components/FeedbackForm";
import { getUser } from "@/lib/auth";
import { FEEDBACK_KINDS, type FeedbackKind } from "@/lib/feedback";

export const metadata: Metadata = {
  title: "Feedback",
  description: "Report a bug, suggest an improvement or request a feature for Mentoro.",
};

type Search = Promise<{ type?: string; from?: string }>;

async function Form({ searchParams }: { searchParams: Search }) {
  const [{ type, from }, user] = await Promise.all([searchParams, getUser()]);
  const kind = (FEEDBACK_KINDS as readonly string[]).includes(type ?? "") ? (type as FeedbackKind) : "bug";
  const pageUrl = from && from.startsWith("/") && !from.startsWith("//") ? from.slice(0, 500) : "";
  return <FeedbackForm signedIn={Boolean(user)} defaultKind={kind} pageUrl={pageUrl} />;
}

export default function FeedbackPage({ searchParams }: { searchParams: Search }) {
  return (
    <>
      <main className="mx-auto grid w-full max-w-5xl gap-8 lg:grid-cols-[1fr_1.5fr]">
        <section className="flex flex-col gap-4">
          <h1 className="text-4xl sm:text-5xl">Help us improve Mentoro</h1>
          <p className="text-slate-400">
            Found a bug? Have an idea that would make lessons better? Every report goes straight to the team and we read all of them.
          </p>
          <ul className="flex flex-col gap-2 text-sm text-slate-300">
            <li>🐞 <strong>Bugs</strong>: tell us the steps so we can reproduce it.</li>
            <li>✨ <strong>Improvements</strong>: what could work better for you.</li>
            <li>💡 <strong>Features</strong>: what you wish Mentoro could do.</li>
          </ul>
          <p className="text-sm text-slate-400">
            Need a reply about your account or billing? Use the <Link href="/contact" className="text-cyan-300 underline">contact form</Link>.
          </p>
        </section>
        <section className="surface-card p-6 sm:p-8">
          <Suspense fallback={<div className="h-[32rem] animate-pulse rounded-[0.8rem] bg-white/5" aria-busy="true" />}>
            <Form searchParams={searchParams} />
          </Suspense>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
