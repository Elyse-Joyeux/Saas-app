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

## 6. Clerk

1. In the Clerk dashboard, add your production domain and switch to production keys before launch.
2. Optional but recommended before launch: **User & Authentication → Restrictions → Sign-up mode → Restricted**, so nobody can create an account through Google on `/sign-in` while you are on the waitlist. Turn it back to Public on launch day.
3. Make sure the admin emails in `ADMIN_EMAILS` are verified on their Clerk accounts.

## 7. Vercel

1. Push the repository to GitHub and import it at <https://vercel.com/new>. The framework is detected as Next.js.
2. In **Settings → Environment Variables**, add every key from `.env.example` for the **Production** environment (and Preview if you use it):
   - `NEXT_PUBLIC_APP_URL` = your domain, e.g. `https://mentoro.app`
   - `NEXT_PUBLIC_WAITLIST_MODE=true`, `NEXT_PUBLIC_LAUNCH_AT=...`, `ADMIN_EMAILS=you@example.com`
   - Clerk, Supabase (including `SUPABASE_SERVICE_ROLE_KEY`), SMTP, Vapi and Sentry keys
3. Deploy. Visit the site in a private window: you should land on `/waitlist`.
4. Sign up with a test address, check the email arrives, then sign in at `/sign-in` with an admin account and open `/admin/waitlist`.
5. Add your custom domain in **Settings → Domains**.

## 7b. App features added (lessons, settings, reminders)

Run `supabase/migrations/20261231120000_app_features.sql` in the Supabase SQL editor. It is safe to run more than once. It adds:

- `session_history.transcript`, `duration_seconds`, `message_count`, plus policies so learners read, save and delete only their own lessons.
- Policies so authors can edit and delete their own companions.
- A `user_preferences` table (lesson defaults, weekly goal, daily reminder, time zone) with a policy so each learner manages only their own row.

What each plan unlocks (checked with Clerk Billing features):

| Feature | Basic | Core | Pro |
|---|---|---|---|
| Saved transcripts | last 3 | all | all |
| Monthly progress report (/progress) | – | yes | yes |
| Full performance dashboard (/progress) | – | – | yes |
| Daily reminder emails | – | – | yes |
| Priority flag on contact messages | – | – | yes |

**Reminders.** Set `CRON_SECRET` (a long random string) in Vercel. `vercel.json` runs `/api/cron/reminders` once a day at 16:00 UTC, which works on the Hobby plan. Each Pro learner with reminders on gets one email on days without a lesson. On Vercel Pro you can change the schedule to hourly (`0 * * * *`) and set `REMINDER_SCHEDULE=hourly` so each learner gets it at the hour they picked. Needs SMTP and `SUPABASE_SERVICE_ROLE_KEY`.

**Contact form.** Messages go to `SUPPORT_EMAIL` (or the first `ADMIN_EMAILS` address) over the same SMTP settings.

**Clerk "Development mode" label.** It is hidden in the app (`unsafe_disableDevelopmentModeWarnings`). Development instances still have limits (100 users, Clerk branding on emails, test-mode billing). Before taking real payments, create a production instance in Clerk, which needs your own domain, then replace the `pk_test_`/`sk_test_` keys with the `pk_live_`/`sk_live_` ones and connect Stripe for live billing.

## 8. Launch day checklist

- [ ] Clerk sign-up mode back to Public
- [ ] `NEXT_PUBLIC_WAITLIST_MODE=false` and redeploy (or `WAITLIST_AUTO_OPEN=true` set in advance)
- [ ] Export the list from `/admin/waitlist` and send the launch email
- [ ] Mark invited people's `status` as `invited` in Supabase
