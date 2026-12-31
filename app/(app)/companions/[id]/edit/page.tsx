import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { ArrowLeft } from "lucide-react";
import CompanionForm from "@/components/CompanionForm";
import { getOwnCompanion } from "@/lib/actions/companion.actions";

export const metadata: Metadata = { title: "Edit companion" };

async function EditCompanion({ params }: { params: Promise<{ id: string }> }) {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in?redirect_url=/companions");
  const { id } = await params;
  const companion = await getOwnCompanion(id);
  if (!companion) notFound();

  return (
    <article className="surface-card mx-auto w-full max-w-xl p-6 sm:p-8">
      <Link href={`/companions/${id}`} className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white">
        <ArrowLeft className="size-4" aria-hidden="true" /> Back to lesson
      </Link>
      <h1 className="mb-6">Edit companion</h1>
      <CompanionForm companion={{ ...companion, id: String(companion.id) }} />
    </article>
  );
}

export default function EditCompanionPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="items-center justify-center">
      <Suspense fallback={<div className="surface-card mx-auto h-96 w-full max-w-xl animate-pulse" aria-busy="true" />}>
        <EditCompanion params={params} />
      </Suspense>
    </main>
  );
}
