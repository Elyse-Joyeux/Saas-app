"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseClient } from "@/lib/supabase";
import { BASIC_SAVED_TRANSCRIPTS, getEntitlements } from "@/lib/entitlements";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type TranscriptLine = { role: "assistant" | "user"; content: string };

const MISSING_COLUMN = new Set(["42703", "PGRST204"]);

// Saves a finished lesson. The transcript is kept when the plan allows it
// (Core and Pro: always; Basic: the most recent few).
export async function saveLesson(input: { companionId: string; transcript: TranscriptLine[]; durationSeconds: number; ownVoiceKey?: boolean }) {
  const ent = await getEntitlements();
  if (!ent.userId) throw new Error("Sign in to save lesson history.");
  if (!UUID.test(input.companionId)) throw new Error("This lesson has an invalid companion ID.");

  const transcript = (Array.isArray(input.transcript) ? input.transcript : [])
    .filter((line) => line && (line.role === "assistant" || line.role === "user") && typeof line.content === "string")
    .slice(0, 400)
    .map((line) => ({ role: line.role, content: line.content.slice(0, 2000) }));
  const durationSeconds = Math.max(0, Math.min(6 * 3600, Math.round(Number(input.durationSeconds) || 0)));

  const supabase = await createSupabaseClient();

  let keepTranscript = transcript.length > 0;
  let transcriptCapped = false;
  if (keepTranscript && !ent.unlimitedHistory) {
    const { count } = await supabase
      .from("session_history")
      .select("id", { count: "exact", head: true })
      .eq("user_id", ent.userId)
      .not("transcript", "is", null);
    if ((count ?? 0) >= BASIC_SAVED_TRANSCRIPTS) {
      keepTranscript = false;
      transcriptCapped = true;
    }
  }

  const base = { user_id: ent.userId, companion_id: input.companionId };
  let { error } = await supabase.from("session_history").insert({
    ...base,
    transcript: keepTranscript ? transcript : null,
    duration_seconds: durationSeconds,
    message_count: transcript.length,
    own_voice_key: input.ownVoiceKey === true,
  });

  // Database not migrated yet: save the lesson without the new columns.
  if (error && MISSING_COLUMN.has(error.code ?? "")) {
    ({ error } = await supabase.from("session_history").insert(base));
    keepTranscript = false;
  }
  if (error?.code === "PGRST205") return { saved: false as const, reason: "table-unavailable" as const };
  if (error) throw new Error(error.message);

  revalidatePath("/my-journey");
  revalidatePath("/history");
  return { saved: true as const, transcriptSaved: keepTranscript, transcriptCapped };
}

export type LessonSummary = {
  id: string;
  created_at: string;
  duration_seconds: number | null;
  message_count: number | null;
  has_transcript: boolean;
  companion: { id: string; name: string; subject: string; topic: string; duration: number } | null;
};

export async function getLessons(page = 1, pageSize = 20) {
  const ent = await getEntitlements();
  if (!ent.userId) return { lessons: [] as LessonSummary[], total: 0, migrated: true };
  const supabase = await createSupabaseClient();

  const from = (page - 1) * pageSize;
  let migrated = true;
  type Row = Record<string, unknown>;
  let data: Row[] | null;
  let count: number | null;
  let error: { code?: string; message: string } | null;
  ({ data, count, error } = await supabase
    .from("session_history")
    .select("id, created_at, duration_seconds, message_count, transcript, companions:companion_id (id, name, subject, topic, duration)", { count: "exact" })
    .eq("user_id", ent.userId)
    .order("created_at", { ascending: false })
    .range(from, from + pageSize - 1));

  if (error && MISSING_COLUMN.has(error.code ?? "")) {
    migrated = false;
    ({ data, count, error } = await supabase
      .from("session_history")
      .select("id, created_at, companions:companion_id (id, name, subject, topic, duration)", { count: "exact" })
      .eq("user_id", ent.userId)
      .order("created_at", { ascending: false })
      .range(from, from + pageSize - 1));
  }
  if (error?.code === "PGRST205") return { lessons: [], total: 0, migrated: false };
  if (error) throw new Error(error.message);

  const lessons: LessonSummary[] = (data ?? []).map((row) => {
    const companion = Array.isArray(row.companions) ? row.companions[0] : row.companions;
    return {
      id: String(row.id),
      created_at: String(row.created_at),
      duration_seconds: (row.duration_seconds as number | null) ?? null,
      message_count: (row.message_count as number | null) ?? null,
      has_transcript: Array.isArray(row.transcript) && row.transcript.length > 0,
      companion: (companion as LessonSummary["companion"]) ?? null,
    };
  });
  return { lessons, total: count ?? lessons.length, migrated };
}

export async function getLesson(id: string) {
  const ent = await getEntitlements();
  if (!ent.userId || !UUID.test(id)) return null;
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("session_history")
    .select("id, created_at, duration_seconds, message_count, transcript, companions:companion_id (id, name, subject, topic, duration)")
    .eq("id", id)
    .eq("user_id", ent.userId)
    .maybeSingle();
  if (error || !data) return null;
  const companion = Array.isArray(data.companions) ? data.companions[0] : data.companions;
  return {
    id: String(data.id),
    created_at: String(data.created_at),
    duration_seconds: (data.duration_seconds as number | null) ?? null,
    transcript: (Array.isArray(data.transcript) ? data.transcript : []) as TranscriptLine[],
    companion: (companion as LessonSummary["companion"]) ?? null,
  };
}

export async function deleteLesson(id: string) {
  const ent = await getEntitlements();
  if (!ent.userId) throw new Error("Sign in first.");
  if (!UUID.test(id)) throw new Error("Invalid lesson.");
  const supabase = await createSupabaseClient();
  const { error } = await supabase.from("session_history").delete().eq("id", id).eq("user_id", ent.userId);
  if (error) throw new Error(error.message);
  revalidatePath("/history");
  revalidatePath("/my-journey");
  return { ok: true as const };
}
