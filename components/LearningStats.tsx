import { Clock, Flame, Sparkles, Trophy } from "lucide-react";

type Session = {
  created_at: string;
  companion: { subject: string; duration: number };
};

const DAY_MS = 24 * 60 * 60 * 1000;
const dayKey = (date: Date) => date.toISOString().slice(0, 10);

function getStats(sessions: Session[], now: Date) {
  const days = new Set(sessions.map((session) => dayKey(new Date(session.created_at))));

  // Streak: consecutive days with a lesson, counting back from today (or yesterday).
  let streak = 0;
  let cursor = new Date(now);
  if (!days.has(dayKey(cursor))) cursor = new Date(cursor.getTime() - DAY_MS);
  while (days.has(dayKey(cursor))) {
    streak += 1;
    cursor = new Date(cursor.getTime() - DAY_MS);
  }

  const minutes = sessions.reduce((sum, session) => sum + (session.companion.duration ?? 0), 0);

  const subjectCounts = new Map<string, number>();
  for (const session of sessions) {
    subjectCounts.set(session.companion.subject, (subjectCounts.get(session.companion.subject) ?? 0) + 1);
  }
  const topSubject = [...subjectCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

  const week = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now.getTime() - (6 - index) * DAY_MS);
    const key = dayKey(date);
    return {
      key,
      label: date.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }),
      count: sessions.filter((session) => dayKey(new Date(session.created_at)) === key).length,
    };
  });

  return { streak, minutes, topSubject, week };
}

export default function LearningStats({ sessions, now }: { sessions: Session[]; now: Date }) {
  const { streak, minutes, topSubject, week } = getStats(sessions, now);
  const max = Math.max(1, ...week.map((day) => day.count));
  const hours = Math.floor(minutes / 60);

  const tiles = [
    { icon: Flame, value: `${streak} day${streak === 1 ? "" : "s"}`, label: "Current streak" },
    { icon: Clock, value: hours > 0 ? `${hours}h ${minutes % 60}m` : `${minutes}m`, label: "Time learning" },
    { icon: Trophy, value: topSubject ?? "—", label: "Favorite subject" },
  ];

  return (
    <section className="grid gap-4 lg:grid-cols-[1fr_1.2fr]" aria-label="Learning stats">
      <div className="grid grid-cols-3 gap-4">
        {tiles.map(({ icon: Icon, value, label }) => (
          <div key={label} className="surface-card flex flex-col gap-2 p-4">
            <Icon className="size-5 text-cyan-300" aria-hidden="true" />
            <p className="truncate text-xl font-bold text-white capitalize">{value}</p>
            <p className="text-xs text-slate-400">{label}</p>
          </div>
        ))}
      </div>
      <div className="surface-card p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-white">Last 7 days</h2>
          <p className="flex items-center gap-1 text-xs text-slate-400">
            <Sparkles className="size-3.5 text-cyan-300" aria-hidden="true" />
            {streak > 0 ? "Keep your streak going today" : "Start a lesson to begin a streak"}
          </p>
        </div>
        <ol className="mt-4 flex h-24 items-end gap-2" aria-label="Lessons per day">
          {week.map((day) => (
            <li key={day.key} className="flex flex-1 flex-col items-center gap-1.5">
              <span className="sr-only">
                {day.label}: {day.count} lesson{day.count === 1 ? "" : "s"}
              </span>
              <span
                aria-hidden="true"
                className={
                  day.count
                    ? "w-full rounded-md bg-linear-to-t from-[#6b5bff] to-[#00e3fd]"
                    : "w-full rounded-md bg-white/5"
                }
                style={{ height: `${Math.max(8, (day.count / max) * 72)}px` }}
              />
              <span aria-hidden="true" className="text-[0.7rem] text-slate-400">
                {day.label}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
