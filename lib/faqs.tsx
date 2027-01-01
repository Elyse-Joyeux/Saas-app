import Link from "next/link";
import type { Faq } from "@/components/marketing/FaqList";

export const billingFaqs: Faq[] = [
  { q: "Can I start for free?", a: "Yes. The Basic plan is free forever and includes 20 conversations a month and up to 3 companions. No card needed." },
  { q: "How does yearly billing work?", a: "You pay for 12 months up front at a lower monthly price. You can switch between monthly and yearly from Settings → Billing." },
  { q: "Can I cancel anytime?", a: "Yes. Cancel from Settings → Billing. You keep your plan until the end of the period you paid for, then move to Basic." },
  { q: "What happens to my companions if I downgrade?", a: "Nothing is deleted. You keep every companion and lesson. On Basic you can create new companions while you have fewer than 3." },
  { q: "Which payment methods are accepted?", a: "Major credit and debit cards, processed securely by Polar, our payment partner. Polar issues your invoices and handles sales tax. Mentoro never sees your card number." },
];

export const helpFaqs: Faq[] = [
  { q: "How do lessons work?", a: <>Pick a companion (or build your own), press <strong>Start Session</strong> and talk. Your tutor speaks with you in real time and adapts to your answers. Press <strong>End Lesson</strong> when you&apos;re done.</> },
  { q: "A lesson says voice minutes are used up. What can I do?", a: "Mentoro's shared voice minutes can run out for a short time. Your account is safe. Lessons on your own key are also unlimited, even on the Basic plan. To keep learning right away, create a free account at dashboard.vapi.ai, copy its Public key (never the Private key), and paste it when the lesson asks, or in Settings → Learning → Voice service. The key stays in your browser only, and you can remove it at any time. When your own Vapi credit runs out, upgrade to Core or Pro to keep learning." },
  { q: "My microphone isn't working", a: "Allow microphone access when the browser asks. If you blocked it, click the lock icon in the address bar, allow the microphone, and reload. Lessons work best in Chrome, Edge or Safari with headphones." },
  { q: "Where can I find past lessons?", a: <>Open <Link href="/history" className="text-cyan-300 underline">Lesson history</Link>. Each lesson has a recap; transcripts are kept for 3 lessons on Basic and for every lesson on Core and Pro.</> },
  { q: "How do I edit or delete a companion?", a: "Open a companion you created. The Edit and Delete buttons are next to its lesson length." },
  { q: "How do daily reminders work?", a: <>On Pro, turn on reminders in <Link href="/settings" className="text-cyan-300 underline">Settings</Link>. You&apos;ll get one email on days you haven&apos;t had a lesson yet.</> },
  { q: "How do I change my email or password, or delete my account?", a: <>Go to <Link href="/settings/account" className="text-cyan-300 underline">Settings → Account &amp; security</Link>. Deleting your account there also erases your companions, lessons and settings.</> },
  { q: "Is my data private?", a: <>Yes. Your lessons are visible only to you. Read the <Link href="/privacy" className="text-cyan-300 underline">privacy policy</Link> for details.</> },
];
