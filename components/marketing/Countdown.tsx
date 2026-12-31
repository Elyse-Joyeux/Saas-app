"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type CountdownProps = {
  /** Launch time as an ISO string. */
  target: string;
  className?: string;
};

function split(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

const pad = (value: number) => String(value).padStart(2, "0");

export default function Countdown({ target, className }: CountdownProps) {
  const targetMs = new Date(target).getTime();
  // null until mounted, so server and client render the same markup.
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  const remaining = now === null ? null : targetMs - now;
  const parts = remaining === null ? null : split(remaining);
  const launched = remaining !== null && remaining <= 0;

  const launchLabel = new Date(target).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  if (launched) {
    return (
      <p className={cn("cta-badge text-sm", className)} role="status">
        Mentoro is open. Early access invites are going out now.
      </p>
    );
  }

  const units = [
    { label: "Days", value: parts ? String(parts.days) : "--" },
    { label: "Hours", value: parts ? pad(parts.hours) : "--" },
    { label: "Minutes", value: parts ? pad(parts.minutes) : "--" },
    { label: "Seconds", value: parts ? pad(parts.seconds) : "--" },
  ];

  return (
    <div className={cn("flex flex-col items-center gap-3", className)}>
      <div
        role="timer"
        aria-label={
          parts
            ? `${parts.days} days, ${parts.hours} hours and ${parts.minutes} minutes until launch on ${launchLabel}`
            : `Launching on ${launchLabel}`
        }
        className="grid grid-cols-4 gap-2 sm:gap-3"
      >
        {units.map(({ label, value }) => (
          <div
            key={label}
            aria-hidden="true"
            className="flex min-w-[4.25rem] flex-col items-center rounded-xl border border-white/10 bg-[#0f1838]/80 px-3 py-3 backdrop-blur sm:min-w-24 sm:px-4 sm:py-4"
          >
            <span className="font-mono text-2xl font-bold text-white tabular-nums sm:text-4xl">{value}</span>
            <span className="mt-1 text-[0.7rem] font-medium tracking-wide text-slate-400 uppercase sm:text-xs">
              {label}
            </span>
          </div>
        ))}
      </div>
      <p className="text-sm text-slate-400">
        Doors open on <span className="font-semibold text-slate-200">{launchLabel}</span>
      </p>
    </div>
  );
}
