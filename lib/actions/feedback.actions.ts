"use server";

import { after } from "next/server";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import * as Sentry from "@sentry/nextjs";
import { getUser } from "@/lib/auth";
import { getAdminEmail } from "@/lib/admin";
import { getEntitlements } from "@/lib/entitlements";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { sendFeedbackAlert } from "@/lib/email";
import { FEEDBACK_KINDS, FEEDBACK_STATUSES } from "@/lib/feedback";

const schema = z.object({
  kind: z.enum(FEEDBACK_KINDS, { message: "Choose what kind of feedback this is." }),
  title: z.string().trim().min(4, "Add a short title (at least 4 characters).").max(140),
  message: z.string().trim().min(10, "Tell us a bit more (at least 10 characters).").max(5000),
  rating: z.coerce.number().int().min(1).max(5).optional(),
  email: z.union([z.literal(""), z.string().trim().toLowerCase().email("Enter a valid email address.").max(254)]).optional(),
  name: z.string().trim().max(80).optional(),
  pageUrl: z.string().trim().max(500).optional(),
  company: z.string().max(0).optional(), // honeypot
});

export type FeedbackState = { ok: boolean; message: string } | null;

const SCREENSHOT_BUCKET = "feedback-screenshots";
const MAX_SCREENSHOT_BYTES = 3 * 1024 * 1024;

// Checks the file really is a JPEG, PNG or WebP image (by its first bytes).
function imageType(bytes: Uint8Array): { mime: string; ext: string } | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return { mime: "image/png", ext: "png" };
  if (
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) return { mime: "image/webp", ext: "webp" };
  return null;
}

// Per-instance limit: 8 reports per IP per hour.
const hits = new Map<string, number[]>();

// Keep only a path on this site, e.g. "/companions/123?x=1".
function cleanPath(value: string | undefined) {
  if (!value) return null;
  return value.startsWith("/") && !value.startsWith("//") ? value.slice(0, 500) : null;
}

export async function submitFeedback(_prev: FeedbackState, form: FormData): Promise<FeedbackState> {
  const parsed = schema.safeParse({
    kind: form.get("kind"),
    title: form.get("title"),
    message: form.get("message"),
    rating: form.get("rating") || undefined,
    email: form.get("email") ?? "",
    name: form.get("name") ?? "",
    pageUrl: form.get("pageUrl") ?? "",
    company: form.get("company") ?? "",
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the form." };
  const data = parsed.data;
  if (data.company) return { ok: true, message: "Thanks for the feedback!" };

  // Optional screenshot (bug reports only).
  const file = form.get("screenshot");
  let screenshot: { bytes: Uint8Array; mime: string; ext: string } | null = null;
  if (file instanceof File && file.size > 0) {
    if (data.kind !== "bug") return { ok: false, message: "Screenshots can only be added to bug reports." };
    if (file.size > MAX_SCREENSHOT_BYTES) return { ok: false, message: "That screenshot is too large. Please use an image under 3 MB." };
    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = imageType(bytes);
    if (!type) return { ok: false, message: "The screenshot must be a PNG, JPG or WebP image." };
    screenshot = { bytes, ...type };
  }

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  if (recent.length >= 8) return { ok: false, message: "You've sent a lot of feedback this hour. Please try again later." };
  hits.set(ip, [...recent, now]);

  const user = await getUser();
  const ent = user ? await getEntitlements() : null;
  const row = {
    user_id: user?.id ?? null,
    email: user?.email ?? (data.email || null),
    name: user?.fullName ?? (data.name || null),
    kind: data.kind,
    title: data.title,
    message: data.message,
    rating: data.rating ?? null,
    page_url: cleanPath(data.pageUrl),
    user_agent: h.get("user-agent")?.slice(0, 300) ?? null,
    plan: ent?.isAdmin ? "admin" : (ent?.plan ?? null),
  };

  const supabase = getSupabaseAdmin();
  let saved = false;
  let screenshotPath: string | null = null;
  if (supabase && screenshot) {
    const path = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.${screenshot.ext}`;
    const { error } = await supabase.storage
      .from(SCREENSHOT_BUCKET)
      .upload(path, screenshot.bytes, { contentType: screenshot.mime, upsert: false });
    if (error) Sentry.captureException(new Error(`feedback screenshot upload failed: ${error.message}`));
    else screenshotPath = path;
  }
  if (supabase) {
    let { error } = await supabase.from("feedback").insert({ ...row, screenshot_path: screenshotPath });
    // Before the screenshot migration runs, save the report without it.
    if (error && (error.code === "42703" || error.code === "PGRST204")) {
      ({ error } = await supabase.from("feedback").insert(row));
    }
    if (error) Sentry.captureException(new Error(`feedback insert failed: ${error.message}`));
    else saved = true;
  }

  const alert = {
    kind: row.kind,
    title: row.title,
    message: row.message,
    email: row.email,
    name: row.name,
    rating: row.rating,
    pageUrl: row.page_url,
    plan: row.plan,
    userId: row.user_id,
    screenshot: screenshot ? { content: Buffer.from(screenshot.bytes), filename: `screenshot.${screenshot.ext}`, contentType: screenshot.mime } : null,
  };

  if (!saved) {
    // Database not ready: try email so the report still reaches the team.
    try {
      const result = await sendFeedbackAlert(alert);
      if (!result.sent) return { ok: false, message: "We couldn't save your feedback right now. Please try again in a few minutes." };
    } catch (err) {
      Sentry.captureException(err);
      return { ok: false, message: "We couldn't save your feedback right now. Please try again in a few minutes." };
    }
  } else {
    // Saved: email the team after the response, without slowing the learner down.
    after(async () => {
      try {
        await sendFeedbackAlert(alert);
      } catch (err) {
        Sentry.captureException(err);
      }
    });
  }

  return {
    ok: true,
    message:
      data.kind === "bug"
        ? "Thanks for reporting this. We've logged the bug and will look into it."
        : data.kind === "praise"
          ? "Thank you, that made our day!"
          : "Thanks! Every idea is read by the team and helps shape Mentoro.",
  };
}

const statusSchema = z.object({ id: z.string().uuid(), status: z.enum(FEEDBACK_STATUSES) });

export async function updateFeedbackStatus(form: FormData) {
  if (!(await getAdminEmail())) return;
  const parsed = statusSchema.safeParse({ id: form.get("id"), status: form.get("status") });
  if (!parsed.success) return;
  const supabase = getSupabaseAdmin();
  if (!supabase) return;
  await supabase
    .from("feedback")
    .update({ status: parsed.data.status, updated_at: new Date().toISOString() })
    .eq("id", parsed.data.id);
  revalidatePath("/admin/feedback");
}
