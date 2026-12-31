import { SignIn } from "@clerk/nextjs";
import { Suspense } from "react";
import Image from "next/image";
import { authAppearance } from "@/lib/clerk-appearance";
import AuthSkeleton from "@/components/AuthSkeleton";

export default function SignInPage() {
  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4 py-12">
      <div className="auth-shell">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl border border-white/10 bg-[#040a28]">
            <Image src="/images/logo.svg" alt="" width={40} height={40} className="rounded-lg" />
          </span>
          <h1 className="mt-4 text-2xl">Sign in to Mentoro</h1>
          <p className="mt-1 text-sm text-slate-400">Welcome back! Please sign in to continue</p>
        </div>
        <AuthSkeleton />
        <Suspense>
          <SignIn appearance={authAppearance} />
        </Suspense>
      </div>
    </div>
  );
}
