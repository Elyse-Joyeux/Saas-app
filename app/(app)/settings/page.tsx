import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CreditCard } from "lucide-react";
import PreferencesForm from "@/components/settings/PreferencesForm";
import OwnVapiKeyForm from "@/components/vapi/OwnVapiKeyForm";
import { getPreferences } from "@/lib/actions/preferences.actions";
import { getEntitlements } from "@/lib/entitlements";

const PLAN_NAMES: Record<string, string> = { basic: "Basic", core: "Core Learner", pro: "Pro Companion" };

async function LearningSettings() {
  const ent = await getEntitlements();
  if (!ent.userId) redirect("/sign-in?redirect_url=/settings");
  const { prefs, available } = await getPreferences();

  return (
    <>
      <section className="surface-card flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-[#6b5bff]/20">
            <CreditCard className="size-5 text-cyan-300" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs text-slate-400">Current plan</p>
            <p className="font-semibold">{ent.isAdmin ? "Admin · full access" : ent.plan ? PLAN_NAMES[ent.plan] : "Basic"}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link href="/settings/billing" className="btn-ghost">Manage billing</Link>
          {ent.plan !== "pro" && !ent.isAdmin && <Link href="/settings/billing" className="btn-primary">Upgrade</Link>}
        </div>
      </section>
      <PreferencesForm initial={prefs} available={available} canUseReminders={ent.reminders} />
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Voice service</h2>
        <OwnVapiKeyForm />
      </section>
    </>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="surface-card h-80 animate-pulse" aria-busy="true" />}>
      <LearningSettings />
    </Suspense>
  );
}
