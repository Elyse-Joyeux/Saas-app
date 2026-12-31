import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createSupabaseClient } from "@/lib/supabase";

// Handles links from Supabase Auth: Google sign-in, email confirmation,
// password reset and email change.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const rawNext = searchParams.get("next") ?? "/companions";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/companions";
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const supabase = await createSupabaseClient();

  let error: string | null = searchParams.get("error_description");
  if (!error && code) {
    ({ error } = await supabase.auth.exchangeCodeForSession(code).then((r) => ({ error: r.error?.message ?? null })));
  } else if (!error && tokenHash && type) {
    ({ error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type }).then((r) => ({ error: r.error?.message ?? null })));
  } else if (!error) {
    error = "This link is incomplete.";
  }

  if (error) {
    const target = new URL("/sign-in", origin);
    target.searchParams.set("error", "That link is invalid or has expired. Please try again.");
    return NextResponse.redirect(target);
  }
  return NextResponse.redirect(new URL(next, origin));
}
