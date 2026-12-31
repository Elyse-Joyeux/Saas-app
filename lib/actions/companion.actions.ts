"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { createSupabaseClient } from "@/lib/supabase";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function createCompanion(formData: CreateCompanion) {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Sign in to save a companion.");
  }

  const access = await getCompanionPermissionStatus();
  if (!access.allowed) {
    if (access.reason === "limit") {
      throw new Error(
        `Your plan allows ${access.limit} active companions. Upgrade your plan to create more.`,
      );
    }
    throw new Error("Choose a subscription plan before creating a companion.");
  }

  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("companions")
    .insert({ ...formData, author: userId })
    .select("id")
    .single();

  if (error) {
    throw new Error(error.message || "Failed to create a companion.");
  }

  revalidatePath("/companions");
  return { id: String(data.id) };
}

export const getAllCompanions = async ({
  limit = 10,
  page = 1,
  subject,
  topic,
}: GetAllCompanions) => {
  const supabase = await createSupabaseClient();

  let query = supabase.from("companions").select();

  if (subject && topic) {
    query = query
      .ilike("subject", `%${subject}%`)
      .or(`topic.ilike.%${topic}%, name.ilike.%${topic}%`);
  } else if (subject) {
    query = query.ilike("subject", `%${subject}%`);
  } else if (topic) {
    query = query.or(`topic.ilike.%${topic}%, name.ilike.%${topic}%`);
  }

  query = query.range((page - 1) * limit, page * limit - 1);

  const { data: companions, error } = await query;

  if (error) throw new Error(error.message);

  return companions;
};

export async function getCompanion(id: string) {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Sign in to access this companion.");
  }

  // Companion IDs are UUIDs. Avoid sending malformed route params to PostgREST.
  if (!UUID_PATTERN.test(id)) {
    return null;
  }

  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("companions")
    .select("id, name, subject, topic, voice, style, duration, author")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data;
}

export async function addToSessionHistory(companionId: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Sign in to save lesson history.");

  if (!UUID_PATTERN.test(companionId)) {
    throw new Error("This lesson has an invalid companion ID.");
  }

  const supabase = await createSupabaseClient();
  const { error } = await supabase.from("session_history").insert({
    user_id: userId,
    companion_id: companionId,
  });

  if (error?.code === "PGRST205") {
    return { saved: false as const, reason: "table-unavailable" as const };
  }
  if (error) throw new Error(error.message);
  return { saved: true as const };
}

export async function getSessionHistory() {
  const { userId } = await auth();
  if (!userId) return { sessions: [], tableUnavailable: false };

  const supabase = await createSupabaseClient();
  const { data: sessions, error } = await supabase
    .from("session_history")
    .select("id, companion_id, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);

  // PGRST205 means PostgREST cannot see the table in its schema cache. Keep
  // My Journey renderable and expose a useful state instead of crashing it.
  if (error?.code === "PGRST205") {
    return { sessions: [], tableUnavailable: true };
  }
  if (error) throw new Error(error.message);
  if (!sessions?.length) return { sessions: [], tableUnavailable: false };

  const companionIds = [
    ...new Set(sessions.map((session) => session.companion_id)),
  ];
  const { data: companions, error: companionError } = await supabase
    .from("companions")
    .select("id, name, subject, topic, duration")
    .in("id", companionIds);

  if (companionError) throw new Error(companionError.message);

  const companionsById = new Map(
    (companions ?? []).map((companion) => [companion.id, companion]),
  );
  const result = sessions.flatMap((session) => {
    const companion = companionsById.get(session.companion_id);
    return companion ? [{ ...session, companion }] : [];
  });
  return { sessions: result, tableUnavailable: false };
}

export async function getRecentSessions(limit = 10) {
  const { userId } = await auth();
  if (!userId) return [];

  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("session_history")
    .select("companions:companion_id (*)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(Math.max(1, limit));

  if (error) throw new Error(error.message);
  return (data ?? []).flatMap(({ companions }) =>
    Array.isArray(companions) ? companions : companions ? [companions] : [],
  );
}

export async function getUserSessions(userId: string, limit = 10) {
  const { userId: currentUserId } = await auth();
  if (!currentUserId) throw new Error("Sign in to view lesson history.");
  if (currentUserId !== userId)
    throw new Error("You can only view your own lesson history.");

  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("session_history")
    .select("companions:companion_id (*)")
    .eq("user_id", currentUserId)
    .order("created_at", { ascending: false })
    .limit(Math.max(1, limit));

  if (error?.code === "PGRST205") {
    return { sessions: [], tableUnavailable: true };
  }
  if (error) throw new Error(error.message);
  return {
    sessions: (data ?? []).flatMap(({ companions }) =>
      Array.isArray(companions) ? companions : companions ? [companions] : [],
    ),
    tableUnavailable: false,
  };
}

export async function getUserCompanions(userId: string) {
  const { userId: currentUserId } = await auth();
  if (!currentUserId) throw new Error("Sign in to view your companions.");
  if (currentUserId !== userId)
    throw new Error("You can only view your own companions.");

  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("companions")
    .select()
    .eq("author", currentUserId);

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function newCompanionPermissions() {
  const access = await getCompanionPermissionStatus();
  return access.allowed;
}

export async function getCompanionPermissionStatus() {
  const { userId, has } = await auth();
  if (!userId) {
    return { allowed: false, limit: 0, count: 0, reason: "sign-in" as const };
  }

  const unlimited =
    has({ plan: "pro" }) ||
    has({ feature: "unlimited_companions" }) ||
    has({ feature: "everything_in_core" });
  const limit = unlimited
    ? null
    : has({ plan: "core" }) || has({ feature: "10_active_companions" })
      ? 10
      : has({ plan: "basic" }) || has({ feature: "3_active_companions" })
        ? 3
        : 0;

  if (limit === null) {
    return { allowed: true, limit: null, count: 0, reason: null };
  }
  if (limit === 0) {
    return { allowed: false, limit: 0, count: 0, reason: "subscription" as const };
  }

  const supabase = await createSupabaseClient();
  const { count, error } = await supabase
    .from("companions")
    .select("id", { count: "exact", head: true })
    .eq("author", userId);

  if (error) throw new Error(error.message);
  const companionCount = count ?? 0;
  const allowed = companionCount < limit;
  return {
    allowed,
    limit,
    count: companionCount,
    reason: allowed ? null : ("limit" as const),
  };
}

export async function getConversationPermissionStatus() {
  const { userId, has } = await auth();
  if (!userId) {
    return { allowed: false, limit: 0, count: 0, remaining: 0, reason: "sign-in" as const };
  }

  const unlimited =
    has({ plan: "core" }) ||
    has({ plan: "pro" }) ||
    has({ feature: "unlimited_conversations" }) ||
    has({ feature: "everything_in_core" });
  if (unlimited) {
    return { allowed: true, limit: null, count: 0, remaining: null, reason: null };
  }

  const hasBasicAllowance =
    has({ plan: "basic" }) || has({ feature: "20_conversations_month" });
  if (!hasBasicAllowance) {
    return {
      allowed: false,
      limit: 0,
      count: 0,
      remaining: 0,
      reason: "subscription" as const,
    };
  }

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const supabase = await createSupabaseClient();
  const { count, error } = await supabase
    .from("session_history")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", monthStart);

  if (error) {
    if (error.code === "PGRST205") {
      return {
        allowed: false,
        limit: 20,
        count: 0,
        remaining: 0,
        reason: "history-unavailable" as const,
      };
    }
    throw new Error(error.message);
  }

  const conversationCount = count ?? 0;
  const remaining = Math.max(0, 20 - conversationCount);
  return {
    allowed: remaining > 0,
    limit: 20,
    count: conversationCount,
    remaining,
    reason: remaining > 0 ? null : ("limit" as const),
  };
}

export async function addBookmark(companionId: string, path: string) {
  const { userId } = await auth();
  if (!userId) return { ok: false as const, reason: "sign-in" as const };
  if (!UUID_PATTERN.test(companionId)) throw new Error("Invalid companion ID.");

  const supabase = await createSupabaseClient();
  const { error } = await supabase.from("bookmarks").upsert(
    { companion_id: companionId, user_id: userId },
    { onConflict: "user_id,companion_id", ignoreDuplicates: true },
  );

  if (error?.code === "PGRST205") {
    return { ok: false as const, reason: "table-unavailable" as const };
  }
  if (error) throw new Error(error.message);
  if (path.startsWith("/")) revalidatePath(path);
  return { ok: true as const, bookmarked: true as const };
}

export async function removeBookmark(companionId: string, path: string) {
  const { userId } = await auth();
  if (!userId) return { ok: false as const, reason: "sign-in" as const };
  if (!UUID_PATTERN.test(companionId)) throw new Error("Invalid companion ID.");

  const supabase = await createSupabaseClient();
  const { error } = await supabase
    .from("bookmarks")
    .delete()
    .eq("companion_id", companionId)
    .eq("user_id", userId);

  if (error?.code === "PGRST205") {
    return { ok: false as const, reason: "table-unavailable" as const };
  }
  if (error) throw new Error(error.message);
  if (path.startsWith("/")) revalidatePath(path);
  return { ok: true as const, bookmarked: false as const };
}

export async function getBookmarkedCompanions(userId: string) {
  const { userId: currentUserId } = await auth();
  if (!currentUserId) throw new Error("Sign in to view bookmarks.");
  if (currentUserId !== userId)
    throw new Error("You can only view your own bookmarks.");

  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("bookmarks")
    .select("companions:companion_id (*)")
    .eq("user_id", currentUserId);

  if (error?.code === "PGRST205") {
    return { companions: [], tableUnavailable: true };
  }
  if (error) throw new Error(error.message);
  return {
    companions: (data ?? []).flatMap(({ companions }) =>
      Array.isArray(companions) ? companions : companions ? [companions] : [],
    ),
    tableUnavailable: false,
  };
}

export async function getBookmarkedCompanionIds() {
  const { userId } = await auth();
  if (!userId) return { ids: [] as string[], tableUnavailable: false };

  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("bookmarks")
    .select("companion_id")
    .eq("user_id", userId);

  if (error?.code === "PGRST205") {
    return { ids: [] as string[], tableUnavailable: true };
  }
  if (error) throw new Error(error.message);
  return {
    ids: (data ?? []).map(({ companion_id }) => companion_id),
    tableUnavailable: false,
  };
}

const companionSchema = (input: CreateCompanion) => {
  const name = String(input.name ?? "").trim().slice(0, 80);
  const subject = String(input.subject ?? "").trim().slice(0, 40);
  const topic = String(input.topic ?? "").trim().slice(0, 200);
  const voice = input.voice === "male" ? "male" : "female";
  const style = input.style === "formal" ? "formal" : "casual";
  const duration = Math.round(Number(input.duration));
  if (!name || !subject || !topic) throw new Error("Name, subject and topic are required.");
  if (!Number.isFinite(duration) || duration < 1 || duration > 120) {
    throw new Error("Duration must be between 1 and 120 minutes.");
  }
  return { name, subject, topic, voice, style, duration };
};

export async function getOwnCompanion(id: string) {
  const { userId } = await auth();
  if (!userId || !UUID_PATTERN.test(id)) return null;
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("companions")
    .select("id, name, subject, topic, voice, style, duration, author")
    .eq("id", id)
    .eq("author", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function updateCompanion(id: string, input: CreateCompanion) {
  const { userId } = await auth();
  if (!userId) throw new Error("Sign in to edit a companion.");
  if (!UUID_PATTERN.test(id)) throw new Error("Invalid companion ID.");
  const values = companionSchema(input);

  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("companions")
    .update(values)
    .eq("id", id)
    .eq("author", userId)
    .select("id");
  if (error) throw new Error(error.message);
  if (!data?.length) {
    throw new Error("Could not update this companion. You can only edit companions you created.");
  }
  revalidatePath("/companions");
  revalidatePath(`/companions/${id}`);
  revalidatePath("/my-journey");
  return { id };
}

export async function deleteCompanion(id: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Sign in to delete a companion.");
  if (!UUID_PATTERN.test(id)) throw new Error("Invalid companion ID.");

  const supabase = await createSupabaseClient();
  // Remove your own bookmarks of it first, so the delete is not blocked.
  await supabase.from("bookmarks").delete().eq("companion_id", id).eq("user_id", userId);

  const { data, error } = await supabase
    .from("companions")
    .delete()
    .eq("id", id)
    .eq("author", userId)
    .select("id");
  if (error?.code === "23503") {
    throw new Error("This companion has lesson history or bookmarks from other learners, so it can't be deleted yet.");
  }
  if (error) throw new Error(error.message);
  if (!data?.length) {
    throw new Error("Could not delete this companion. You can only delete companions you created.");
  }
  revalidatePath("/companions");
  revalidatePath("/my-journey");
  return { ok: true as const };
}
