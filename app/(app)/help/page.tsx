import type { Metadata } from "next";
import SiteFooter from "@/components/marketing/SiteFooter";
import Link from "next/link";
import { BookOpen, CreditCard, LifeBuoy, Mic } from "lucide-react";
import FaqList from "@/components/marketing/FaqList";
import { billingFaqs, helpFaqs } from "@/lib/faqs";

export const metadata: Metadata = { title: "Help center", description: "Answers about lessons, companions, billing and your account." };

const topics = [
  { icon: Mic, title: "Lessons", text: "Starting a lesson, microphone and voice.", href: "#lessons" },
  { icon: BookOpen, title: "Companions", text: "Building, editing and history.", href: "#lessons" },
  { icon: CreditCard, title: "Billing", text: "Plans, invoices and cancelling.", href: "#billing" },
  { icon: LifeBuoy, title: "Contact us", text: "We usually reply within a day.", href: "/contact" },
];

export default function HelpPage() {
  return (
    <>
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-10">
      <section className="text-center">
        <h1 className="text-4xl sm:text-5xl">How can we help?</h1>
        <p className="mt-3 text-slate-400">Quick answers to common questions about Mentoro.</p>
      </section>
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {topics.map(({ icon: Icon, title, text, href }) => (
          <Link key={title} href={href} className="surface-card flex flex-col gap-2 p-5 transition hover:border-[#6b5bff]/60">
            <Icon className="size-5 text-cyan-300" aria-hidden="true" />
            <p className="font-semibold">{title}</p>
            <p className="text-sm text-slate-400">{text}</p>
          </Link>
        ))}
      </section>
      <section id="lessons" className="scroll-mt-24">
        <h2 className="mb-4 text-2xl font-bold">Lessons and account</h2>
        <FaqList items={helpFaqs} />
      </section>
      <section id="billing" className="scroll-mt-24">
        <h2 className="mb-4 text-2xl font-bold">Billing</h2>
        <FaqList items={billingFaqs} />
      </section>
      <section className="cta-section lg:max-w-none">
        <h2 className="text-2xl font-bold">Still need help?</h2>
        <p className="text-slate-300">Send us a message and we&apos;ll get back to you.</p>
        <Link href="/contact" className="btn-primary">Contact support</Link>
        <Link href="/feedback" className="btn-ghost">Report a bug or share an idea</Link>
      </section>
    </main>
    <SiteFooter />
    </>
  );
}
