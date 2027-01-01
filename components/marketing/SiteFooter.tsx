import Brand from "@/components/Brand";
import Link from "next/link";

const links = [
  { href: "/companions", label: "Companions" },
  { href: "/pricing", label: "Pricing" },
  { href: "/help", label: "Help" },
  { href: "/contact", label: "Contact" },
  { href: "/feedback", label: "Feedback" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

export default function SiteFooter({ variant = "site" }: { variant?: "site" | "waitlist" }) {
  const isWaitlist = variant === "waitlist";

  return (
    <footer className="site-footer">
      <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <Brand href={isWaitlist ? "/waitlist" : "/"} />
        <p>Voice-first AI learning companions.</p>
        {isWaitlist ? (
          <nav className="flex flex-wrap items-center gap-4" aria-label="Footer">
            <Link href="/privacy" className="hover:text-white">Privacy</Link>
            <Link href="/terms" className="hover:text-white">Terms</Link>
            <Link href="/help" className="hover:text-white">Help</Link>
            <Link href="/feedback" className="hover:text-white">Feedback</Link>
            <span>&copy; Mentoro</span>
          </nav>
        ) : (
          <nav className="flex flex-wrap gap-4" aria-label="Footer">
            {links.map(({ href, label }) => (
              <Link key={href} href={href} className="hover:text-white">
                {label}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </footer>
  );
}
