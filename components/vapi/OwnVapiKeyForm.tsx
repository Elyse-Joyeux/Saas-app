"use client";

import { useState, useSyncExternalStore } from "react";
import { KeyRound, ExternalLink } from "lucide-react";
import { getOwnVapiKey, isValidVapiPublicKey, setOwnVapiKey, subscribeOwnVapiKey } from "@/lib/vapi-key";

type Props = {
  // Shown when the lesson failed because Mentoro's voice credit ran out.
  reason?: "credit" | "settings";
  onSaved?: () => void;
};

export default function OwnVapiKeyForm({ reason = "settings", onSaved }: Props) {
  const savedKey = useSyncExternalStore(subscribeOwnVapiKey, getOwnVapiKey, () => null);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const key = value.trim();
    if (!isValidVapiPublicKey(key)) {
      setError("That doesn't look like a Vapi public key. It looks like 1a2b3c4d-1234-… (36 characters). Use the Public key, not the Private key.");
      return;
    }
    setOwnVapiKey(key);
    setValue("");
    setError(null);
    onSaved?.();
  };

  const masked = savedKey ? `${savedKey.slice(0, 8)}…${savedKey.slice(-4)}` : null;

  return (
    <div className="rounded-[0.9rem] border border-cyan-300/30 bg-cyan-300/5 p-4 text-left text-sm">
      <div className="flex items-start gap-3">
        <KeyRound className="mt-0.5 size-5 shrink-0 text-cyan-300" aria-hidden="true" />
        <div className="flex flex-col gap-1">
          <p className="font-semibold text-white">
            {reason === "credit" ? "Voice lessons are busy right now" : "Use your own Vapi key"}
          </p>
          <p className="text-slate-300">
            {reason === "credit"
              ? "Mentoro's shared voice minutes are used up for the moment. Your account and lessons are safe. To keep learning right away, paste your own free Vapi public key and we'll reconnect instantly."
              : "Voice lessons normally run on Mentoro's voice minutes. If you have your own Vapi account, lessons can run on your key instead."}
          </p>
        </div>
      </div>

      {masked ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/5 px-3 py-2">
          <span className="text-slate-200">Using your key <code className="text-cyan-200">{masked}</code></span>
          <button type="button" className="text-xs font-semibold text-slate-300 underline" onClick={() => setOwnVapiKey(null)}>
            Remove and use Mentoro&apos;s
          </button>
        </div>
      ) : (
        <form onSubmit={save} className="mt-3 flex flex-col gap-2">
          <label htmlFor="own-vapi-key" className="text-xs text-slate-400">Vapi public key</label>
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
            <button type="submit" className="btn-primary h-10 px-4">{reason === "credit" ? "Connect & retry" : "Save key"}</button>
          </div>
          {error && <p role="alert" className="text-xs text-red-300">{error}</p>}
        </form>
      )}

      <ol className="mt-3 list-decimal space-y-0.5 pl-5 text-xs text-slate-400">
        <li>
          Sign up free at{" "}
          <a href="https://dashboard.vapi.ai" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 text-cyan-300 underline">
            dashboard.vapi.ai <ExternalLink className="size-3" aria-hidden="true" />
          </a>{" "}
          (new accounts get free credit).
        </li>
        <li>Open <strong>API Keys</strong> and copy the <strong>Public key</strong>. Never paste the Private key.</li>
        <li>Your key stays in this browser only. Mentoro never stores it on its servers.</li>
      </ol>
    </div>
  );
}
