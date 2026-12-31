import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import AuthCard from "@/components/auth/AuthCard";
import SignUpForm from "@/components/auth/SignUpForm";
import { getUser } from "@/lib/auth";
import { safeRedirect } from "@/lib/redirect";

export const metadata: Metadata = { title: "Create your account" };

type Search = Promise<{ redirect_url?: string }>;

async function Content({ searchParams }: { searchParams: Search }) {
  const next = safeRedirect((await searchParams).redirect_url);
  if (await getUser()) redirect(next);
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
