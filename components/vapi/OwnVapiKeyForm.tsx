"use client";

import { useState, useSyncExternalStore } from "react";
import { Check, ExternalLink, KeyRound } from "lucide-react";
import { getOwnVapiKey, isValidVapiPublicKey, setOwnVapiKey, subscribeOwnVapiKey } from "@/lib/vapi-key";

type Props = {
  // credit: Mentoro's voice minutes ran out. limit: the learner used their
  // 20 Basic lessons this month. settings: opened from Settings.
  reason?: "credit" | "limit" | "settings";
  onSaved?: () => void;
};

const COPY = {
  credit: {
    title: "Voice lessons are busy right now",
    text: "Mentoro's shared voice minutes are used up for the moment. Your account and lessons are safe. Add your own free Vapi key and we'll reconnect you straight away.",
    button: "Connect & start lesson",
  },
  limit: {
    title: "Keep learning with your own voice key",
    text: "You've used this month's 20 Basic lessons. Add your own free Vapi key and keep going with unlimited lessons, no upgrade needed.",
    button: "Connect & start lesson",
  },
  settings: {
    title: "Use your own Vapi key",
    text: "Voice lessons normally run on Mentoro's voice minutes. You can run them on your own Vapi account instead.",
    button: "Save key",
  },
} as const;

const BENEFITS = [
  "Unlimited lessons: the 20-a-month Basic limit doesn't apply",
  "Never blocked when Mentoro's shared voice minutes run low",
  "Vapi gives new accounts free credit to start",
  "You control your usage and spending in your own Vapi dashboard",
];

export default function OwnVapiKeyForm({ reason = "settings", onSaved }: Props) {
  const savedKey = useSyncExternalStore(subscribeOwnVapiKey, getOwnVapiKey, () => null);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const copy = COPY[reason];

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const key = value.trim();
    if (!isValidVapiPublicKey(key)) {
      setError("That doesn't look like a Vapi public key. It has 36 characters, like 1a2b3c4d-1234-5678-9abc-1234567890ab. Make sure you copied the Public key, not the Private key.");
      return;
    }
    setOwnVapiKey(key);
    setValue("");
    setError(null);
    onSaved?.();
  };

  const masked = savedKey ? `${savedKey.slice(0, 8)}…${savedKey.slice(-4)}` : null;

  return (
    <div className="rounded-[0.9rem] border border-cyan-300/30 bg-cyan-300/5 p-4 text-left text-sm sm:p-5">
      <div className="flex items-start gap-3">
        <KeyRound className="mt-0.5 size-5 shrink-0 text-cyan-300" aria-hidden="true" />
        <div className="flex flex-col gap-1">
          <p className="font-semibold text-white">{copy.title}</p>
          <p className="text-slate-300">{copy.text}</p>
        </div>
      </div>

      <div className="mt-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-cyan-200">Benefits of using your own key</p>
        <ul className="mt-2 flex flex-col gap-1.5">
          {BENEFITS.map((b) => (
            <li key={b} className="flex items-start gap-2 text-slate-200">
              <Check className="mt-0.5 size-4 shrink-0 text-cyan-300" aria-hidden="true" /> {b}
            </li>
          ))}
        </ul>
      </div>

      {masked ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/5 px-3 py-2">
          <span className="text-slate-200">Using your key <code className="text-cyan-200">{masked}</code></span>
          <button type="button" className="text-xs font-semibold text-slate-300 underline" onClick={() => setOwnVapiKey(null)}>
            Remove and use Mentoro&apos;s
          </button>
        </div>
      ) : (
        <>
          <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-cyan-200">How to get your key (about 2 minutes)</p>
          <ol className="mt-2 flex list-decimal flex-col gap-1.5 pl-5 text-slate-300">
            <li>
              Open{" "}
              <a href="https://dashboard.vapi.ai" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 text-cyan-300 underline">
                dashboard.vapi.ai <ExternalLink className="size-3" aria-hidden="true" />
              </a>{" "}
              in a new tab and sign up for free (Google or email).
            </li>
            <li>Finish the short welcome steps until you reach your dashboard.</li>
            <li>Open <strong>API Keys</strong> (in the left menu, or under your organization settings).</li>
            <li>
              Find the <strong>Public key</strong> section and click the copy icon next to the key.{" "}
              <span className="text-amber-200">Never copy the Private key.</span>
            </li>
            <li>Come back here, paste it in the box below and press <strong>{copy.button}</strong>.</li>
          </ol>

          <form onSubmit={save} className="mt-4 flex flex-col gap-2">
            <label htmlFor="own-vapi-key" className="text-xs text-slate-400">Your Vapi public key</label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="own-vapi-key"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                autoComplete="off"
                spellCheck={false}
                className="input h-10 flex-1 rounded-[0.7rem] border border-white/10 bg-[#040a28] px-3 font-mono text-xs"
              />
              <button type="submit" className="btn-primary h-10 px-4">{copy.button}</button>
            </div>
            {error && <p role="alert" className="text-xs text-red-300">{error}</p>}
          </form>
        </>
      )}

      <p className="mt-3 text-xs text-slate-400">
        Your key stays in this browser only. Mentoro never stores it on its servers, and you can remove it any time in Settings → Learning.
        When your Vapi credit runs out, upgrade to Core or Pro to keep learning on Mentoro&apos;s voice.
      </p>
    </div>
  );
}
