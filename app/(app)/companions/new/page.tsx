import CompanionForm from "@/components/CompanionForm";
import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import FeatureIconGrid from "@/components/marketing/FeatureIconGrid";
import { getCompanionPermissionStatus } from "@/lib/actions/companion.actions";
import { getPreferences } from "@/lib/actions/preferences.actions";

const NewCompanionContent = async () => {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in?redirect_url=/companions/new");

  const access = await getCompanionPermissionStatus();

  if (!access.allowed) {
    return (
      <main className="companion-limit max-w-none">
        <div className="mb-6">
          <FeatureIconGrid />
        </div>
        <Link href="/pricing" className="cta-badge mb-4">
          Upgrade Your Plan
        </Link>
        <h1>You&apos;ve Reached Your Limit</h1>
        <p className="max-w-md text-slate-400">
          {access.reason === "limit"
            ? `You've reached your companion limit. Upgrade to create more companions and unlock premium features.`
            : "Choose an active subscription plan to create a companion."}
        </p>
        <Link href="/pricing" className="btn-primary mt-4 min-w-72 justify-center">
          Upgrade My Plan
        </Link>
      </main>
    );
  }

  const { prefs } = await getPreferences();

  return (
    <main className="items-center justify-center">
      <article className="surface-card mx-auto w-full max-w-xl p-6 sm:p-8">
        <h1 className="mb-6">Companion Builder</h1>
        <CompanionForm
          defaults={{ voice: prefs.default_voice, style: prefs.default_style, duration: prefs.default_duration }}
        />
      </article>
    </main>
  );
};

const NewCompanion = () => (
  <Suspense fallback={<main aria-busy="true">Loading companion builder…</main>}>
    <NewCompanionContent />
  </Suspense>
);

export default NewCompanion;
