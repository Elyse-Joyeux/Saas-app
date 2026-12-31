import { ClerkLoading } from "@clerk/nextjs";

// Placeholder shown while Clerk's sign-in widget loads.
export default function AuthSkeleton() {
  return (
    <ClerkLoading>
      <div className="flex flex-col gap-5" aria-busy="true" aria-label="Loading sign-in form">
        <div className="h-11 animate-pulse rounded-[0.8rem] bg-white/5" />
        <div className="h-px bg-white/10" />
        <div className="h-4 w-28 animate-pulse rounded bg-white/5" />
        <div className="h-11 animate-pulse rounded-[0.8rem] bg-white/5" />
        <div className="h-11 animate-pulse rounded-[0.8rem] bg-linear-to-r from-[#6b5bff]/40 to-[#00e3fd]/40" />
      </div>
    </ClerkLoading>
  );
}
