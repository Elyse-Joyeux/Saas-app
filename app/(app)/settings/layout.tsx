import type { Metadata } from "next";
import { Suspense } from "react";
import SettingsTabs from "@/components/settings/SettingsTabs";

export const metadata: Metadata = { title: "Settings", robots: { index: false } };

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <header>
        <h1 className="text-3xl font-bold sm:text-4xl">Settings</h1>
        <p className="mt-2 text-slate-400">Manage your learning preferences, account and plan.</p>
      </header>
      <Suspense fallback={<div className="h-10" />}>
        <SettingsTabs />
      </Suspense>
      {children}
    </main>
  );
}
