import { getSupabaseAdmin } from "@/lib/supabase-admin";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function page(title: string, body: string, status = 200) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title} | Mentoro</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#050c30;color:#e2e8f0;font-family:system-ui,sans-serif;padding:16px}main{max-width:420px;background:#0f1838;border:1px solid #1e2a55;border-radius:16px;padding:32px;text-align:center}h1{color:#fff;font-size:22px;margin:0 0 12px}p{color:#94a3b8;line-height:1.5}button,a.btn{display:inline-block;margin-top:16px;border:0;cursor:pointer;background:linear-gradient(90deg,#6b5bff,#00e3fd);color:#040a28;font-weight:700;padding:12px 20px;border-radius:12px;text-decoration:none;font-size:15px}button:focus-visible,a:focus-visible{outline:2px solid #67e8f9;outline-offset:3px}</style></head><body><main>${body}</main></body></html>`;
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

// GET shows a confirmation button, so link scanners in mail apps cannot unsubscribe people by accident.
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (!UUID.test(token)) return page("Link not valid", "<h1>This link is not valid</h1><p>Check that you copied the whole link from the email.</p>", 400);
  return page(
    "Unsubscribe",
    `<h1>Leave the Mentoro waitlist?</h1><p>We'll stop emailing you about early access.</p><form method="post"><input type="hidden" name="token" value="${token}"><button type="submit">Unsubscribe</button></form>`,
  );
}

// POST unsubscribes. Also handles one-click unsubscribe from mail apps (RFC 8058).
export async function POST(request: Request) {
  const url = new URL(request.url);
  let token = url.searchParams.get("token") ?? "";
  if (!token) {
    const form = await request.formData().catch(() => null);
    token = String(form?.get("token") ?? "");
  }
  if (!UUID.test(token)) return page("Link not valid", "<h1>This link is not valid</h1>", 400);

  const admin = getSupabaseAdmin();
  if (!admin) return page("Try again later", "<h1>Something went wrong</h1><p>Please try again later.</p>", 503);

  const { error } = await admin.from("waitlist").update({ status: "unsubscribed" }).eq("unsubscribe_token", token);
  if (error) return page("Try again later", "<h1>Something went wrong</h1><p>Please try again later.</p>", 500);

  return page(
    "Unsubscribed",
    `<h1>You're unsubscribed</h1><p>You won't get more waitlist emails from Mentoro.</p><a class="btn" href="/waitlist">Back to Mentoro</a>`,
  );
}
