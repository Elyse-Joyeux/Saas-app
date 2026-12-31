import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import AuthCard from "@/components/auth/AuthCard";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";
import { getUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Choose a new password" };

async function Content() {
  if (!(await getUser())) {
    return (
      <div className="flex flex-col gap-3 text-center text-sm text-slate-400">
        <p>Your reset link has expired or was already used.</p>
        <Link href="/forgot-password" className="btn-primary h-11">Request a new link</Link>
      </div>
    );
  }
  return <ResetPasswordForm />;
}

export default function ResetPasswordPage() {
  return (
    <AuthCard title="Choose a new password">
      <Suspense fallback={<div className="h-48 animate-pulse rounded-[0.8rem] bg-white/5" aria-busy="true" />}>
        <Content />
      </Suspense>
    </AuthCard>
  );
}
