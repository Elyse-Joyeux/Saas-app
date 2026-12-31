import "server-only";
import { auth } from "@clerk/nextjs/server";
import { createSupabaseClient } from "@/lib/supabase";

export type ProgressSession = { created_at: string; minutes: number; subject: string };

const MISSING_COLUMN = new Set(["42703", "PGRST204"]);

// Lessons from the last ~6 months, with their real length when known
// (planned length otherwise).
export async function getProgressSessions(days = 190): Promise<{ sessions: ProgressSession[]; available: boolean }> {
  const { userId } = await auth();
  if (!userId) return { sessions: [], available: false };
  const supabase = await createSupabaseClient();
  const since = new Date(Date.now() - days * 86_400_000).toISOString();

  const run = (withDuration: boolean) =>
    supabase
      .from("session_history")
      .select(withDuration ? "created_at, duration_seconds, companions:companion_id (subject, duration)" : "created_at, companions:companion_id (subject, duration)")
      .eq("user_id", userId)
      .gte("created_at", since)
      .order("created_at", { ascending: true })
      .limit(2000);

  let { data, error } = await run(true);
  if (error && MISSING_COLUMN.has(error.code ?? "")) ({ data, error } = await run(false));
  if (error) return { sessions: [], available: false };

  const sessions = ((data ?? []) as unknown as Record<string, unknown>[]).map((row) => {
    const c = (Array.isArray(row.companions) ? row.companions[0] : row.companions) as { subject?: string; duration?: number } | null;
    const secs = typeof row.duration_seconds === "number" ? row.duration_seconds : null;
    return {
      created_at: String(row.created_at),
      minutes: secs && secs > 0 ? Math.max(1, Math.round(secs / 60)) : c?.duration ?? 0,
      subject: c?.subject ?? "other",
    };
  });
  return { sessions, available: true };
}
