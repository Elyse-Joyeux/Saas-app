import type { Metadata } from "next";
import Link from "next/link";
import Brand from "@/components/Brand";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <header className="navbar sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <Brand href="/admin/waitlist" />
          <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-xs font-semibold text-slate-300">
            Admin
          </span>
        </div>
        <nav className="flex items-center gap-2 text-sm" aria-label="Admin">
          <Link href="/admin/waitlist" className="btn-ghost h-10">
            Waitlist
          </Link>
          <Link href="/admin/feedback" className="btn-ghost h-10">
            Feedback
          </Link>
          <Link href="/" className="btn-ghost h-10">
            Open app
          </Link>
        </nav>
      </header>
      {children}
    </>
  );
}
