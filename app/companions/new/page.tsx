
import CompanionForm from '@/components/CompanionForm';
import React from 'react'
import { Suspense } from 'react'
import { auth } from "@clerk/nextjs/server"
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getCompanionPermissionStatus } from '@/lib/actions/companion.actions';

const NewCompanionContent = async () => {
  const { userId } = await auth()
  if(!userId) redirect('/sign-in');

  const access = await getCompanionPermissionStatus();

  if (!access.allowed) {
    return (
      <main className="rounded-border flex max-w-xl flex-col gap-4 bg-white p-6">
        <h1>Companion limit reached</h1>
        <p className="text-muted-foreground">
          {access.reason === "limit"
            ? `Your current plan allows ${access.limit} active companions. You have ${access.count}. Upgrade to create more.`
            : "Choose an active subscription plan to create a companion."}
        </p>
        <Link href="/subscription" className="btn-primary w-fit">View subscription plans</Link>
      </main>
    );
  }

  return (
    <main className="lg:w-1/3 md:w-2/3 items-center justify-center">
      <article className="w-full gap-4 flex flex-col">
        <h1>Companion Builder</h1>
        <CompanionForm />
      </article>
    </main>
  )
}

const NewCompanion = () => (
  <Suspense fallback={<main className="lg:w-1/3 md:w-2/3" aria-busy="true" />}>
    <NewCompanionContent />
  </Suspense>
)

export default NewCompanion
