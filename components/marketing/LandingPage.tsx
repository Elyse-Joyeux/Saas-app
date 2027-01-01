import type { CSSProperties } from "react";
import { Suspense } from "react";
import Link from "next/link";
import { Mic, Sparkles, GraduationCap } from "lucide-react";
import Aurora from "@/components/react-bits/Aurora";
import GradientText from "@/components/react-bits/GradientText";
import SpotlightCard from "@/components/react-bits/SpotlightCard";
import ProductPreview from "@/components/marketing/ProductPreview";
import SessionPreview from "@/components/marketing/SessionPreview";
import PlanPreview from "@/components/marketing/PlanPreview";
import AuthCtas from "@/components/marketing/AuthCtas";
import SiteFooter from "@/components/marketing/SiteFooter";

const steps = [
  { title: "Create a companion", body: "Choose a name, subject, voice, and speaking style." },
  { title: "Launch a voice lesson", body: "Talk through the topic in real time, at your own pace." },
  { title: "Track your journey", body: "Save companions, recap sessions, and pick up where you left off." },
];

export default function LandingPage() {
  return (
    <>
      <main className="relative max-w-none gap-0 overflow-hidden px-0 pt-0 pb-0">
        <section className="relative isolate overflow-hidden px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
          <Aurora colorStops={["#7C3AED", "#00e3fd", "#60A5FA"]} />
          <div className="relative mx-auto max-w-4xl text-center">
            <p className="mb-4 text-sm font-medium text-cyan-300">AI teaching platform</p>
            <h1 className="text-4xl leading-tight font-bold text-white sm:text-6xl">
              Meet Mentoro, your{" "}
              <GradientText colors={["#A78BFA", "#00e3fd", "#60A5FA"]}>learning companion</GradientText>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base text-slate-300 sm:text-lg">
              Build personal AI tutors, learn through voice conversations, and keep every lesson in a private dashboard
              designed for real progress.
            </p>
            <Suspense fallback={<div className="mt-8 h-12" aria-hidden="true" />}>
              <AuthCtas />
            </Suspense>
          </div>
        </section>

        <section className="mx-auto grid max-w-[1280px] gap-5 px-5 py-8 sm:px-8 md:grid-cols-3 lg:px-12">
          {[
            {
              icon: Sparkles,
              title: "Personalized tutors",
              body: "Companions adapt to the subject, topic, and style you choose.",
            },
            {
              icon: Mic,
              title: "Voice-first practice",
              body: "Speak naturally and get explanations that stay short and clear.",
            },
            {
              icon: GraduationCap,
              title: "A living study log",
              body: "Completed lessons, bookmarks, and companions live in My Journey.",
            },
          ].map(({ icon: Icon, title, body }) => (
            <SpotlightCard
              key={title}
              className="bg-[#0f1838] p-6"
              style={{ "--spotlight-card-surface": "#0f1838" } as CSSProperties}
            >
              <Icon className="mb-4 size-6 text-cyan-300" aria-hidden="true" />
              <h2 className="text-xl font-semibold text-white">{title}</h2>
              <p className="mt-2 text-sm text-slate-400">{body}</p>
            </SpotlightCard>
          ))}
        </section>

        <section className="mx-auto max-w-[1280px] px-5 py-10 sm:px-8 lg:px-12">
          <h2 className="mb-6 text-3xl font-bold text-white">How it works</h2>
          <ol className="grid gap-5 md:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="surface-card p-6">
                <p className="text-sm font-semibold text-cyan-300">Step {index + 1}</p>
                <h3 className="mt-2 text-xl font-semibold text-white">{step.title}</h3>
                <p className="mt-2 text-sm text-slate-400">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto max-w-[1280px] px-5 py-10 sm:px-8 lg:px-12">
          <ProductPreview />
        </section>

        <section className="mx-auto max-w-[1280px] px-5 py-10 sm:px-8 lg:px-12">
          <div className="mb-6">
            <h2 className="text-3xl font-bold text-white">See a lesson in action</h2>
            <p className="mt-2 text-slate-400">A live companion, your mic, and a transcript — without leaving the page.</p>
          </div>
          <SessionPreview />
        </section>

        <section className="mx-auto max-w-[1400px] px-5 py-10 sm:px-8 lg:px-10">
          <div className="mb-10 text-center">
            <h2 className="text-3xl font-bold text-white sm:text-5xl">Choose Your Learning Journey</h2>
            <p className="mx-auto mt-3 max-w-2xl text-slate-400">
              Start free, upgrade anytime. Unlock smarter conversations, deeper insights, and unlimited potential with a
              plan that fits your goals.
            </p>
          </div>
          <Suspense fallback={<div className="h-[560px]" aria-hidden="true" />}>
            <PlanPreview />
          </Suspense>
        </section>

        <section className="mx-auto max-w-[1280px] px-5 py-12 sm:px-8 lg:px-12">
          <div className="surface-card flex flex-col items-center gap-5 px-6 py-12 text-center">
            <h2 className="text-3xl font-bold text-white">Start learning your way</h2>
            <p className="max-w-xl text-slate-400">
              Create an account, pick a plan when you are ready, or join the waitlist for a guided demo.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/sign-up" className="btn-primary">
                Sign up
              </Link>
              <Link href="/sign-in" className="btn-signin">
                Sign in
              </Link>
              <Link href="/waitlist?intent=demo#join" className="btn-ghost">
                Request a demo
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
