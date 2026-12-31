import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import AuthCard from "@/components/auth/AuthCard";
import SignInForm from "@/components/auth/SignInForm";
import { getUser } from "@/lib/auth";
import { safeRedirect } from "@/lib/redirect";

export const metadata: Metadata = { title: "Sign in" };

type Search = Promise<{ redirect_url?: string; error?: string }>;

async function Content({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  const next = safeRedirect(params.redirect_url);
  if (await getUser()) redirect(next);
  return <SignInForm next={next} error={params.error?.slice(0, 200)} />;
}

export default function SignInPage({ searchParams }: { searchParams: Search }) {
  return (
    <AuthCard title="Sign in to Mentoro" subtitle="Welcome back! Please sign in to continue">
      <Suspense fallback={<div className="h-80 animate-pulse rounded-[0.8rem] bg-white/5" aria-busy="true" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}
