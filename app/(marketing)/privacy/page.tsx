import type { Metadata } from "next";
import LegalPage from "@/components/marketing/LegalPage";

export const metadata: Metadata = { title: "Privacy policy", alternates: { canonical: "/privacy" } };

const contact = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      updated="December 31, 2026"
      sections={[
        {
          heading: "What we collect",
          body: (
            <>
              <p>
                When you join the waitlist we store your email address and, if you give them, your first name and who
                Mentoro is for. We also store how you found us (a referral code or campaign tag) and a one-way hash of
                your network address, used only to block spam signups.
              </p>
              <p>
                When you use the app we store your account details from our sign-in provider, the companions you create,
                your bookmarks and the lessons you complete.
              </p>
            </>
          ),
        },
        {
          heading: "How we use it",
          body: (
            <p>
              To tell you when early access opens, to run your account and lessons, to keep the service secure, and to
              understand which features people use. We do not sell your personal data.
            </p>
          ),
        },
        {
          heading: "Voice lessons",
          body: (
            <p>
              During a lesson your microphone audio is streamed to our voice and AI providers so the companion can hear
              and answer you. We only access the microphone after you start a lesson and give permission in your browser.
            </p>
          ),
        },
        {
          heading: "Service providers",
          body: (
            <p>
              We use trusted providers to run Mentoro: Supabase (sign-in and database), Polar (payments, as merchant of record), Vapi and its AI
              and voice partners (lessons), Sentry (error monitoring), Vercel (hosting) and an email provider for waitlist
              emails. They process data only to provide their service to us.
            </p>
          ),
        },
        {
          heading: "Your choices",
          body: (
            <p>
              Every waitlist email has an unsubscribe link. You can ask us to see, correct or delete your data at any
              time{contact ? (
                <>
                  {" "}by writing to <a className="text-cyan-300 underline" href={`mailto:${contact}`}>{contact}</a>
                </>
              ) : (
                " by replying to any email from us"
              )}.
            </p>
          ),
        },
        {
          heading: "Retention",
          body: (
            <p>
              We keep waitlist entries until launch plus a reasonable period after, or until you unsubscribe and ask us
              to delete them. Account data is kept while your account is active.
            </p>
          ),
        },
      ]}
    />
  );
}
