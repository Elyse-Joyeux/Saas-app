import { Suspense } from "react";
import { UserProfile } from "@clerk/nextjs";

// Clerk's account manager: profile, emails, password, 2FA, connected accounts,
// active devices, billing (plans, payment methods, invoices) and account deletion.
export default function AccountSettingsPage() {
  return (
    <div className="w-full">
      <Suspense fallback={<div className="surface-card h-96 animate-pulse" aria-busy="true" />}>
        <UserProfile
          routing="path"
          path="/settings/account"
          appearance={{
            elements: {
              rootBox: "w-full",
              cardBox: "w-full max-w-none shadow-none border border-white/10 rounded-[1.1rem]",
            },
          }}
        />
      </Suspense>
    </div>
  );
}
