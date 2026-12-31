import { Suspense, type CSSProperties } from "react";
import type { Metadata } from "next";
import { BookOpen, ChevronDown, Mic, Sparkles, Timer } from "lucide-react";
import Aurora from "@/components/react-bits/Aurora";
import GradientText from "@/components/react-bits/GradientText";
import SpotlightCard from "@/components/react-bits/SpotlightCard";
import ProductPreview from "@/components/marketing/ProductPreview";
import SessionPreview from "@/components/marketing/SessionPreview";
import WaitlistForm from "@/components/marketing/WaitlistForm";
import SiteFooter from "@/components/marketing/SiteFooter";
import Countdown from "@/components/marketing/Countdown";
import WaitlistCount from "@/components/marketing/WaitlistCount";
import { getLaunchDate } from "@/lib/launch";

const title = "Join the Mentoro waitlist";
const description =
  "Mentoro is a voice-first learning app. Build an AI companion for any subject, learn by talking with it, and get early access when we open.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/waitlist" },
  openGraph: { title, description, url: "/waitlist", siteName: "Mentoro", type: "website" },
  twitter: { card: "summary", title, description },
};

const features = [
  {
    icon: Sparkles,
    title: "A companion you set up yourself",
    body: "Give it a name, a subject and a topic. Pick the voice and how formal it sounds.",
  },
  {
    icon: Mic,
    title: "Lessons you speak through",
    body: "Ask questions out loud and get short spoken answers. A transcript follows along on screen.",
  },
  {
    icon: BookOpen,
    title: "Your own library",
    body: "Every companion you build is saved. Bookmark the ones you return to most.",
  },
  {
    icon: Timer,
    title: "Sessions that fit your day",
    body: "Run a 10 minute recap before class or a longer session at night. Finished lessons are logged for you.",
  },
];

const steps = [
  { title: "Build a companion", body: "Choose the subject, the topic, a voice and a speaking style." },
  { title: "Start a lesson", body: "Turn on your mic and talk. The companion explains one part at a time and checks you are following." },
  { title: "Come back to it", body: "Completed lessons and saved companions stay on your account." },
];

const faqs = [
  {
    q: "What is Mentoro?",
    a: "A learning app built around voice. You create an AI companion for the subject you are studying and learn by having a conversation with it.",
  },
  {
    q: "Which subjects can I study?",
    a: "Maths, science, language, coding, history and economics to begin with. You choose the exact topic for each companion.",
  },
  {
    q: "Does joining the waitlist cost anything?",
    a: "No. Joining is free and you are not signing up for a plan.",
  },
  {
    q: "When does Mentoro open?",
    a: "The countdown at the top of this page shows the opening date. Everyone on the list gets an email the day access opens, starting with the people who signed up first and those who invited friends.",
  },
  {
    q: "Can schools or teams use Mentoro?",
    a: "Yes. Choose \"School or team\" when you join, or use the Request a demo link, and we will reach out about a walkthrough for your group.",
  },
  {
    q: "What will you do with my email address?",
    a: "We use it to tell you when early access opens. We do not sell it or share it.",
  },
];

const section = "mx-auto w-full max-w-[1280px] px-5 py-12 sm:px-8 sm:py-16 lg:px-12";

export default function WaitlistPage() {
  const launchAt = getLaunchDate().toISOString();
  return (
    <>
      <main className="relative max-w-none gap-0 overflow-hidden px-0 pt-0 pb-0">
        <section className="relative isolate overflow-hidden px-5 pt-16 pb-12 sm:px-8 sm:pt-24 lg:px-12">
          <Aurora colorStops={["#7C3AED", "#00e3fd", "#60A5FA"]} />
          <div className="relative mx-auto flex max-w-4xl flex-col items-center text-center">
            <p className="cta-badge mb-5">Early access opening soon</p>
            <h1 className="max-w-3xl text-4xl leading-tight font-bold text-white sm:text-6xl">
              Learn any subject by{" "}
              <GradientText colors={["#A78BFA", "#00E3FD", "#60A5FA"]}>talking it through</GradientText>
            </h1>
            <p className="mt-5 max-w-2xl text-base text-slate-300 sm:text-lg">
              Mentoro gives you an AI learning companion with a voice. Pick a subject, start a lesson and ask
              questions the way you would with a tutor.
            </p>
            <Countdown target={launchAt} className="mt-8" />
            <div className="mt-8 w-full">
              <Suspense fallback={<div className="mx-auto h-48 w-full max-w-xl" aria-hidden="true" />}>
                <WaitlistForm />
              </Suspense>
            </div>
            <Suspense fallback={null}>
              <div className="mt-4">
                <WaitlistCount />
              </div>
            </Suspense>
          </div>
        </section>

        <section className={section} aria-labelledby="preview-heading">
          <div className="mb-8 max-w-2xl">
            <p className="text-sm font-medium text-cyan-300">Product preview</p>
            <h2 id="preview-heading" className="mt-1 text-3xl font-bold text-white">
              What a lesson looks like
            </h2>
            <p className="mt-2 text-slate-400">
              Your companion speaks, you answer, and the transcript keeps up underneath.
            </p>
          </div>
          <SessionPreview />
        </section>

        <section className={section} aria-labelledby="benefits-heading">
          <div className="mb-8 max-w-2xl">
            <h2 id="benefits-heading" className="text-3xl font-bold text-white">
              Why learn this way
            </h2>
            <p className="mt-2 text-slate-400">Explaining an idea out loud shows you quickly which parts you understand.</p>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {features.map(({ icon: Icon, title, body }) => (
              <SpotlightCard
                key={title}
                className="bg-[#0f1838] p-6"
                style={{ "--spotlight-card-surface": "#0f1838" } as CSSProperties}
              >
                <div className="mb-4 flex size-11 items-center justify-center rounded-xl bg-linear-to-br from-violet-500/30 to-cyan-400/20">
                  <Icon className="size-5 text-cyan-300" aria-hidden="true" />
                </div>
                <h3 className="text-xl font-semibold text-white">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{body}</p>
              </SpotlightCard>
            ))}
          </div>
        </section>

        <section className={section} aria-labelledby="steps-heading">
          <h2 id="steps-heading" className="mb-8 text-3xl font-bold text-white">
            How it works
          </h2>
          <ol className="grid gap-5 md:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="surface-card p-6">
                <p className="text-sm font-semibold text-cyan-300">Step {index + 1}</p>
                <h3 className="mt-2 text-xl font-semibold text-white">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className={section} aria-label="Example companions">
          <ProductPreview eyebrow="Inside the app" title="A companion for each subject" showToolbar={false} limit={3} />
        </section>

        <section className={`${section} max-w-3xl!`} aria-labelledby="faq-heading">
          <h2 id="faq-heading" className="mb-6 text-center text-3xl font-bold text-white">
            Questions
          </h2>
          <div className="flex flex-col gap-3">
            {faqs.map(({ q, a }) => (
              <details key={q} className="surface-card group px-5 py-4">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 rounded-lg font-semibold text-white [&::-webkit-details-marker]:hidden">
                  {q}
                  <ChevronDown className="size-4 shrink-0 text-slate-400 transition group-open:rotate-180" aria-hidden="true" />
                </summary>
                <p className="pt-1 pb-2 text-sm leading-relaxed text-slate-400">{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className={section}>
          <div className="cta-section px-6 py-12 lg:max-w-none!">
            <h2 className="text-3xl font-bold text-white">Be there when Mentoro opens</h2>
            <p className="max-w-xl text-slate-400">Leave your email and we will write to you once, on the day you can get in.</p>
            <div className="flex flex-wrap justify-center gap-3">
              <a href="#join" className="btn-primary h-12 px-6">
                Join the waitlist
              </a>
              <a href="/waitlist?intent=demo#join" className="btn-signin h-12 px-6">
                Request a demo
              </a>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter variant="waitlist" />
    </>
  );
}
