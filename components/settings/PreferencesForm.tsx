"use client";

import { useState, useTransition } from "react";
import { Bell, Check, Lock } from "lucide-react";
import Link from "next/link";
import { savePreferences, type Preferences } from "@/lib/actions/preferences.actions";

const field = "input h-11 w-full rounded-[0.8rem] border border-white/10 bg-[#040a28] px-4 text-sm";

function hourLabel(h: number) {
  const suffix = h < 12 ? "AM" : "PM";
  const hr = h % 12 === 0 ? 12 : h % 12;
  return `${hr}:00 ${suffix}`;
}

function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-50 ${checked ? "bg-linear-to-r from-[#6b5bff] to-[#00e3fd]" : "bg-white/15"}`}
    >
      <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${checked ? "left-[1.375rem]" : "left-0.5"}`} />
    </button>
  );
}

export default function PreferencesForm({ initial, canUseReminders, available }: { initial: Preferences; canUseReminders: boolean; available: boolean }) {
  const [prefs, setPrefs] = useState<Preferences>(initial);
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [zones, setZones] = useState<string[]>(() => Array.from(new Set([initial.timezone, "UTC"])));

  // Load the full time zone list the first time the picker is used.
  const loadZones = () => {
    if (zones.length > 2) return;
    const all = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
    setZones(Array.from(new Set([prefs.timezone, "UTC", ...all])));
  };
  const applyMyZone = () => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!tz) return;
    setZones((z) => (z.includes(tz) ? z : [tz, ...z]));
    set("timezone", tz);
  };

  const set = <K extends keyof Preferences>(key: K, value: Preferences[K]) => {
    setStatus(null);
    setPrefs((p) => ({ ...p, [key]: value }));
  };

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const res = await savePreferences(prefs);
          setStatus(res.ok ? { ok: true, text: "Settings saved." } : { ok: false, text: res.error });
        });
      }}
    >
      {!available && (
        <p className="rounded-[0.8rem] border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-200" role="status">
          Settings storage is not set up yet. Run the latest Supabase migration to save these preferences.
        </p>
      )}

      <fieldset className="surface-card grid gap-4 p-5 sm:grid-cols-3">
        <legend className="sr-only">Lesson defaults</legend>
        <h2 className="font-semibold sm:col-span-3">Lesson defaults</h2>
        <p className="-mt-3 text-sm text-slate-400 sm:col-span-3">Used to prefill the companion builder.</p>
        <label className="flex flex-col gap-1.5 text-sm">
          Voice
          <select className={field} value={prefs.default_voice} onChange={(e) => set("default_voice", e.target.value as Preferences["default_voice"])}>
            <option value="female">Female</option>
            <option value="male">Male</option>
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          Speaking style
          <select className={field} value={prefs.default_style} onChange={(e) => set("default_style", e.target.value as Preferences["default_style"])}>
            <option value="casual">Casual</option>
            <option value="formal">Formal</option>
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          Lesson length (minutes)
          <input className={field} type="number" min={5} max={60} value={prefs.default_duration} onChange={(e) => set("default_duration", Number(e.target.value))} />
        </label>
      </fieldset>

      <fieldset className="surface-card grid gap-4 p-5">
        <legend className="sr-only">Goals and reminders</legend>
        <h2 className="font-semibold">Goals and reminders</h2>
        <label className="flex flex-col gap-1.5 text-sm sm:max-w-xs">
          Weekly goal (lessons per week)
          <input className={field} type="number" min={1} max={21} value={prefs.weekly_goal} onChange={(e) => set("weekly_goal", Number(e.target.value))} />
        </label>

        <div className="flex items-start justify-between gap-4 rounded-[0.8rem] bg-white/5 p-4">
          <div>
            <p className="flex items-center gap-2 font-medium"><Bell className="size-4 text-cyan-300" aria-hidden="true" /> Daily learning reminder</p>
            <p className="mt-1 text-sm text-slate-400">
              An email nudge on days you haven&apos;t had a lesson yet.
              {!canUseReminders && (
                <span className="mt-1 flex items-center gap-1 text-cyan-300">
                  <Lock className="size-3.5" aria-hidden="true" /> Included in Pro. <Link href="/pricing" className="underline">See plans</Link>
                </span>
              )}
            </p>
          </div>
          <Toggle label="Daily learning reminder" checked={prefs.daily_reminder && canUseReminders} disabled={!canUseReminders} onChange={(v) => set("daily_reminder", v)} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm">
            Reminder time
            <select className={field} value={prefs.reminder_hour} disabled={!canUseReminders} onChange={(e) => set("reminder_hour", Number(e.target.value))}>
              {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{hourLabel(h)}</option>)}
            </select>
          </label>
          <div className="flex flex-col gap-1.5 text-sm">
            <label htmlFor="pref-timezone" className="flex items-center justify-between">
              Time zone
              <button type="button" onClick={applyMyZone} className="text-xs text-cyan-300 underline">Use my time zone</button>
            </label>
            <select id="pref-timezone" className={field} value={prefs.timezone} onFocus={loadZones} onPointerDown={loadZones} onChange={(e) => set("timezone", e.target.value)}>
              {zones.map((z) => <option key={z} value={z}>{z.replaceAll("_", " ")}</option>)}
            </select>
          </div>
        </div>
      </fieldset>

      <fieldset className="surface-card p-5">
        <legend className="sr-only">Email</legend>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-semibold">Product updates</h2>
            <p className="mt-1 text-sm text-slate-400">Occasional emails about new subjects and features.</p>
          </div>
          <Toggle label="Product updates" checked={prefs.product_updates} onChange={(v) => set("product_updates", v)} />
        </div>
      </fieldset>

      <div className="flex items-center gap-3">
        <button type="submit" className="btn-primary" disabled={pending || !available}>
          {pending ? "Saving…" : "Save settings"}
        </button>
        {status && (
          <p role="status" className={`flex items-center gap-1 text-sm ${status.ok ? "text-emerald-300" : "text-red-300"}`}>
            {status.ok && <Check className="size-4" aria-hidden="true" />}{status.text}
          </p>
        )}
      </div>
    </form>
  );
}
