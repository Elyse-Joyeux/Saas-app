import type { Metadata } from "next";
import SiteFooter from "@/components/marketing/SiteFooter";
import Link from "next/link";
import { Suspense } from "react";
import { currentUser } from "@clerk/nextjs/server";
import { Mail } from "lucide-react";
import ContactForm from "@/components/ContactForm";

export const metadata: Metadata = { title: "Contact", description: "Get in touch with the Mentoro team." };

async function PrefilledForm() {
  const user = await currentUser().catch(() => null);
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(" ");
  return <ContactForm defaultName={name} defaultEmail={user?.primaryEmailAddress?.emailAddress ?? ""} />;
}

export default function ContactPage() {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  return (
    <>
    <main className="mx-auto grid w-full max-w-5xl gap-8 lg:grid-cols-[1fr_1.4fr]">
      <section className="flex flex-col gap-4">
        <h1 className="text-4xl sm:text-5xl">Contact us</h1>
        <p className="text-slate-400">Questions about lessons, billing or partnerships? Send a message and we&apos;ll get back to you, usually within one business day. Pro members get priority replies.</p>
        <p className="text-sm text-slate-400">Looking for a quick answer? Try the <Link href="/help" className="text-cyan-300 underline">help center</Link>.</p>
        {email && (
          <a href={`mailto:${email}`} className="inline-flex items-center gap-2 text-sm text-slate-200 hover:text-white">
            <Mail className="size-4 text-cyan-300" aria-hidden="true" /> {email}
          </a>
        )}
      </section>
      <section className="surface-card p-6 sm:p-8">
        <Suspense fallback={<ContactForm />}>
          <PrefilledForm />
        </Suspense>
      </section>
    </main>
    <SiteFooter />
    </>
  );
}
