import Link from "next/link";
import Brand from "@/components/Brand";

export default function NotFound() {
  return (
    <main className="min-h-screen items-center justify-center text-center">
      <Brand />
      <p className="mt-6 text-sm font-semibold text-cyan-300">404</p>
      <h1 className="text-4xl">This page doesn&apos;t exist</h1>
      <p className="max-w-md text-slate-400">The link may be broken or the page may have moved.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn-primary h-11 px-6">
          Go home
        </Link>
        <Link href="/companions" className="btn-signin h-11 px-6">
          Browse companions
        </Link>
      </div>
    </main>
  );
}
