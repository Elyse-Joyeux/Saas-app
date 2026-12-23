
import CompanionForm from '@/components/CompanionForm';
import React from 'react'
import { Suspense } from 'react'
import { auth } from "@clerk/nextjs/server"
import { redirect } from 'next/navigation';

const NewCompanionContent = async () => {
  const { userId } = await auth()
  if(!userId) redirect('/sign-in')

  return (
    <main className="lg:w-1/3 md:w-2/3 items-center justify-center">
      <article className="w-full gap-4 flex flex-col">
        <h1>Comapanion Builder</h1>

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
