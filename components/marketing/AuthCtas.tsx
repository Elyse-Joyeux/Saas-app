import Link from "next/link";

export default function AuthCtas() {
  return (
    <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
      <Link href="/sign-up" className="btn-primary h-12 px-6">
        Sign up
      </Link>
      <Link href="/sign-in" className="btn-signin flex h-12 items-center px-6">
        Sign in
      </Link>
      <Link href="/waitlist?intent=demo#join" className="btn-ghost flex h-12 items-center px-6">
        Request a demo
      </Link>
    </div>
  );
}
