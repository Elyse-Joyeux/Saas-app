import { auth } from "@clerk/nextjs/server";
import { createClient } from "@supabase/supabase-js";

export async function createSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error("Supabase environment variables are not configured.");
  }

  // Resolve Clerk's request-scoped token before handing a callback to
  // Supabase. Realtime may invoke accessToken later, after prerendering has
  // ended, when Next request APIs such as headers() are no longer available.
  const { getToken } = await auth();
  const accessToken = await getToken();

  return createClient(supabaseUrl, supabasePublishableKey, {
    accessToken: async () => accessToken,
  });
}
