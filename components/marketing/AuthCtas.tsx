"use client";

import Link from "next/link";
import { SignInButton, SignUpButton } from "@clerk/nextjs";

export default function AuthCtas() {
  return (
    <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
      <SignUpButton mode="redirect">
        <button type="button" className="btn-primary h-12 px-6">
          Sign up
        </button>
      </SignUpButton>
      <SignInButton mode="redirect">
        <button type="button" className="btn-signin h-12 px-6">
          Sign in
        </button>
      </SignInButton>
      <Link href="/waitlist?intent=demo#join" className="btn-ghost flex h-12 items-center px-6">
        Request a demo
      </Link>
    </div>
  );
}
