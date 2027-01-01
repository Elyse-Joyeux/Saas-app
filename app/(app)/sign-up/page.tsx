import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import AuthCard from "@/components/auth/AuthCard";
import SignUpForm from "@/components/auth/SignUpForm";
import { getUser } from "@/lib/auth";
import { safeRedirect } from "@/lib/redirect";
import { isWaitlistGateActive } from "@/lib/launch";
import Link from "next/link";

export const metadata: Metadata = { title: "Create your account" };

type Search = Promise<{ redirect_url?: string }>;

async function Content({ searchParams }: { searchParams: Search }) {
  const next = safeRedirect((await searchParams).redirect_url);
  if (await getUser()) redirect(next);
  if (isWaitlistGateActive()) {
    return (
      <div className="flex flex-col gap-4">
        <div className="rounded-[0.8rem] border border-cyan-300/30 bg-cyan-300/10 p-4 text-sm text-slate-200">
          <p className="font-semibold text-white">Sign-ups open at launch</p>
          <p className="mt-1">Mentoro isn&apos;t open yet. Join the waitlist and we&apos;ll email you the moment it launches.</p>
          <Link href="/waitlist" className="btn-primary mt-3 inline-flex">Join the waitlist</Link>
        </div>
        <details className="text-sm text-slate-400">
          <summary className="cursor-pointer">Mentoro team member? Create your account</summary>
          <div className="mt-4"><SignUpForm next={next} /></div>
        </details>
      </div>
    );
  }
  return <SignUpForm next={next} />;
}

export default function SignUpPage({ searchParams }: { searchParams: Search }) {
  return (
    <AuthCard title="Create your Mentoro account" subtitle="Start learning with AI companions in minutes">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-[0.8rem] bg-white/5" aria-busy="true" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}
