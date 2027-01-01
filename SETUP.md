# Mentoro launch setup

This guide takes Mentoro from this repository to a live waitlist on Vercel, then to a full launch.

## 1. How the pre-launch flow works

- With `NEXT_PUBLIC_WAITLIST_MODE=true`, every visitor who opens any page (including `/`) is sent to `/waitlist`. Only `/waitlist`, `/privacy`, `/terms`, `/sign-in` and `/admin` stay reachable. Sign-up is closed.
- The waitlist page shows a countdown to the launch date (see section 4).
- A signup saves the visitor to the Supabase `waitlist` table, shows their place in line and a personal invite link, and sends a confirmation email.
- People in `ADMIN_EMAILS` can sign in at `/sign-in` and use the full app while everyone else sees the waitlist. They also get the admin dashboard at `/admin/waitlist` (stats, search, CSV export).
- Launch day: set `NEXT_PUBLIC_WAITLIST_MODE=false` and redeploy, or set `WAITLIST_AUTO_OPEN=true` ahead of time so the gate lifts on its own when the countdown ends.

## 2. Waitlist table columns

| Column | Type | Why |
| --- | --- | --- |
| `id` | uuid, primary key | Row id |
| `email` | citext, unique | Case-insensitive, so `Ada@x.com` and `ada@x.com` are the same person |
| `name` | text, optional | Personal greeting in emails |
| `role` | text, optional | student, parent, teacher, professional, school, other. Tells you who your audience is |
| `source` | text | `waitlist-page` or `demo-request` |
| `referral_code` | text, unique | Each person's invite code (`/waitlist?ref=CODE`) |
| `referred_by` | text | The code of whoever invited them. Lets you reward top referrers |
| `utm_source`, `utm_medium`, `utm_campaign` | text | Which ad or post brought them |
| `status` | text | pending, invited, joined, unsubscribed |
| `confirmation_sent_at` | timestamptz | When the confirmation email went out |
| `unsubscribe_token` | uuid, unique | Secret for the unsubscribe link in emails |
| `ip_hash` | text | One-way hash of the IP, only for spam rate limiting (no raw IPs stored) |
| `user_agent` | text | Spotting bot signups |
| `created_at`, `updated_at` | timestamptz | Position in line and audit trail |

## 3. Supabase

1. Open your Supabase project → **SQL Editor**.
2. Run `supabase/migrations/20261223000000_create_waitlist.sql`, then `supabase/migrations/20261231000000_waitlist_v2.sql`. Both are safe to run again.
3. Copy the keys from **Project Settings → API Keys**:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - Publishable key → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - Secret / `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (server only, never put it in a `NEXT_PUBLIC_` variable)

### Row level security policies (already in the migration)

```sql
alter table public.waitlist enable row level security;
alter table public.waitlist force row level security;

-- The public can only add a fresh, pending row. No reads, updates or deletes.
create policy "Anyone can join the waitlist"
  on public.waitlist for insert
  to anon, authenticated
  with check (
    status = 'pending'
    and confirmation_sent_at is null
    and char_length(email::text) between 3 and 254
  );

revoke all on public.waitlist from anon, authenticated;
grant insert (email, name, role, source, referred_by, utm_source, utm_medium, utm_campaign)
  on public.waitlist to anon, authenticated;
```

Why this shape: the email list is the valuable part, so no public role can ever `select` it. The app reads it on the server with the service role key (which bypasses RLS), only for signed-in admins. Column grants stop anyone from setting `status`, `referral_code` or tokens through the public API.

## 4. Countdown

Pick one:

- **Exact date (recommended):** `NEXT_PUBLIC_LAUNCH_AT=2027-01-15T09:00:00Z`
- **Start date plus days:** `NEXT_PUBLIC_WAITLIST_STARTED_AT=2026-12-31T00:00:00Z` and `NEXT_PUBLIC_WAITLIST_DAYS=15`

If neither date is set, the countdown runs `NEXT_PUBLIC_WAITLIST_DAYS` (default 15) from the moment the site was built. That resets on every deploy, so set a date for production. Changing any `NEXT_PUBLIC_` value needs a redeploy.

## 5. Email (Gmail app password)

1. In the Google account that will send the emails, turn on 2-Step Verification.
2. Go to <https://myaccount.google.com/apppasswords>, create a password named "Mentoro", and copy the 16 characters without spaces.
3. Set:

```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=the-gmail-address@gmail.com
SMTP_PASSWORD=the16characterpassword
EMAIL_FROM=Mentoro <the-gmail-address@gmail.com>
```

Gmail allows about 500 emails a day. If the waitlist grows past that, switch the same variables to a transactional provider's SMTP (Resend, Postmark, SendGrid, Brevo). No code change is needed.

If email is not configured, signups still save; the admin page shows "email not configured".

## 6. Sign-in (Supabase Auth) and payments (Polar)

Mentoro uses **Supabase Auth** for accounts and **Polar** for payments. Both are free to start, work on a `*.vercel.app` address, and Polar pays out to Rwanda.

### Supabase Auth

1. **Authentication → URL Configuration**
   - Site URL: `https://mentoro-three.vercel.app` (your live address)
   - Redirect URLs: add `https://mentoro-three.vercel.app/**` and `http://localhost:3000/**`
2. **Authentication → Sign In / Providers → Email**: keep it on, with "Confirm email" on.
3. **Authentication → Emails → SMTP Settings**: turn on custom SMTP with the same Gmail details as below (host `smtp.gmail.com`, port 465, your Gmail address, the app password, sender name Mentoro). Supabase's built-in mailer only sends to your own team's addresses and only a few per hour, so sign-up emails need this.
4. **Google sign-in (optional)**: in Google Cloud Console → APIs & Services → Credentials, create an *OAuth client ID* of type *Web application*. Add the redirect URI that Supabase shows under Authentication → Providers → Google (it ends in `/auth/v1/callback`). Paste the Client ID and Secret into Supabase and enable Google. Then set `NEXT_PUBLIC_AUTH_GOOGLE=true` in Vercel.
5. **Waitlist period**: /sign-up stays open so admins can create their accounts; everyone else is still sent to the waitlist after signing in. To block new accounts completely, turn off "Allow new users to sign up" under Authentication → Sign In / Providers once your admins have signed up, and turn it back on at launch.
6. Admins in `ADMIN_EMAILS` must sign up and confirm their email.

If you used Clerk before: remove Clerk from Supabase → Authentication → Third-party auth, and delete the `CLERK_*` and `NEXT_PUBLIC_CLERK_*` variables in Vercel. Old Clerk test accounts don't carry over.

### Polar

Test everything in the **sandbox** first (<https://sandbox.polar.sh>, separate account and keys), then repeat in production (<https://polar.sh>).

1. Create an organization. In production, finish the account review and connect payouts (Stripe Connect Express supports Rwanda).
2. **Products**: create four recurring products:
   - Core Learner, monthly, $30
   - Core Learner, yearly, $315
   - Pro Companion, monthly, $58.50
   - Pro Companion, yearly, $595.80 ($49.65/mo)

   Prices shown on the site come from `lib/plans.ts`; keep them the same as in Polar.

   Copy each product ID into `POLAR_PRODUCT_CORE_MONTHLY`, `POLAR_PRODUCT_CORE_YEARLY`, `POLAR_PRODUCT_PRO_MONTHLY` and `POLAR_PRODUCT_PRO_YEARLY`. Basic is free and has no product.
3. **Settings → Developers**: create an access token and put it in `POLAR_ACCESS_TOKEN` (Vercel type: Secret).
4. **Settings → Webhooks**: add the endpoint `https://mentoro-three.vercel.app/api/webhooks/polar`, format *Raw*, with all `subscription.*`, `order.*` and `customer.*` events. Copy the secret into `POLAR_WEBHOOK_SECRET` (Secret).
5. **Settings → Customer portal**: allow customers to change plans and cancel, so upgrades from Core to Pro happen there.
6. Set `POLAR_SERVER=sandbox` while testing (pay with card `4242 4242 4242 4242`, any future date, any CVC). Switch to `production` with the production token, product IDs and webhook secret when you go live.

How it works: the plan buttons open Polar's checkout. Polar links the purchase to the learner's account ID. The app reads the learner's active subscription from Polar (cached a few minutes, and refreshed straight away by the webhook) and unlocks the plan's features. "Manage subscription" in Settings → Billing opens Polar's customer portal.

## 7. Vercel

1. Push the repository to GitHub and import it at <https://vercel.com/new>. The framework is detected as Next.js.
2. In **Settings → Environment Variables**, add every key from `.env.example` for the **Production** environment (and Preview if you use it):
   - `NEXT_PUBLIC_APP_URL` = your domain, e.g. `https://mentoro.app`
   - `NEXT_PUBLIC_WAITLIST_MODE=true`, `NEXT_PUBLIC_LAUNCH_AT=...`, `ADMIN_EMAILS=you@example.com`
   - Supabase (including `SUPABASE_SERVICE_ROLE_KEY`), Polar, SMTP, Vapi and Sentry keys
3. Deploy. Visit the site in a private window: you should land on `/waitlist`.
4. Sign up with a test address, check the email arrives, then sign in at `/sign-in` with an admin account and open `/admin/waitlist`.
5. Add your custom domain in **Settings → Domains**.

## 7b. App features added (lessons, settings, reminders)

Run `supabase/migrations/20261231120000_app_features.sql` in the Supabase SQL editor. It is safe to run more than once. It adds:

- `session_history.transcript`, `duration_seconds`, `message_count`, plus policies so learners read, save and delete only their own lessons.
- Policies so authors can edit and delete their own companions.
- A `user_preferences` table (lesson defaults, weekly goal, daily reminder, time zone) with a policy so each learner manages only their own row.

What each plan unlocks (from the learner's active Polar subscription):

| Feature | Basic | Core | Pro |
|---|---|---|---|
| Saved transcripts | last 3 | all | all |
| Monthly progress report (/progress) | – | yes | yes |
| Full performance dashboard (/progress) | – | – | yes |
| Daily reminder emails | – | – | yes |
| Priority flag on contact messages | – | – | yes |

**Reminders.** Set `CRON_SECRET` (a long random string) in Vercel. `vercel.json` runs `/api/cron/reminders` once a day at 16:00 UTC, which works on the Hobby plan. Each Pro learner with reminders on gets one email on days without a lesson. On Vercel Pro you can change the schedule to hourly (`0 * * * *`) and set `REMINDER_SCHEDULE=hourly` so each learner gets it at the hour they picked. Needs SMTP and `SUPABASE_SERVICE_ROLE_KEY`.

**Contact form.** Messages go to `SUPPORT_EMAIL` (or the first `ADMIN_EMAILS` address) over the same SMTP settings.

## 8. Launch day checklist

- [ ] Supabase "Allow new users to sign up" back on
- [ ] `POLAR_SERVER=production` with production token, product IDs and webhook secret
- [ ] `NEXT_PUBLIC_WAITLIST_MODE=false` and redeploy (or `WAITLIST_AUTO_OPEN=true` set in advance)
- [ ] Export the list from `/admin/waitlist` and send the launch email
- [ ] Mark invited people's `status` as `invited` in Supabase

## Feedback inbox and own voice keys

- Run `supabase/migrations/20270101090000_feedback.sql` in the Supabase SQL editor. Learners send bug reports and ideas at `/feedback`; admins read and triage them at `/admin/feedback`. New reports are emailed to `SUPPORT_EMAIL` (or the first `ADMIN_EMAILS` address).
- When Mentoro's Vapi credit runs out, lessons offer learners the option to paste their own Vapi **public** key (also in Settings → Learning → Voice service). The key is stored only in the learner's browser, and lessons then use an on-the-fly tutor assistant on their account.
- Also run `20270101100000_own_voice_key.sql` (lessons on a learner's own key don't count toward the Basic limit) and `20270101101000_feedback_screenshots.sql` (private `feedback-screenshots` Storage bucket for bug report screenshots).
