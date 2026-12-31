# Mentoro

Mentoro is a voice-first learning app. Students create subject-specific companions, start live lessons with Vapi, and review their companions and completed sessions in My Journey.

## Stack

- Next.js 16 App Router and React
- Supabase Auth for accounts (email + password, Google, password reset)
- Supabase Postgres for companions, bookmarks, lessons and preferences
- Polar for subscription payments (merchant of record)
- Vapi for voice lessons
- Sentry for error monitoring

## Requirements

- Node.js 20.9 or newer
- npm
- Supabase, Polar, Vapi, and Sentry accounts for their app services

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local` in the repository root and set the keys for your own development instances:

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_replace_me
   SUPABASE_SERVICE_ROLE_KEY=replace_me

   POLAR_SERVER=sandbox
   POLAR_ACCESS_TOKEN=replace_me
   POLAR_WEBHOOK_SECRET=replace_me
   POLAR_PRODUCT_CORE_MONTHLY=replace_me
   POLAR_PRODUCT_CORE_YEARLY=replace_me
   POLAR_PRODUCT_PRO_MONTHLY=replace_me
   POLAR_PRODUCT_PRO_YEARLY=replace_me

   NEXT_PUBLIC_VAPI_WEB_TOKEN=replace_me
   NEXT_PUBLIC_VAPI_ASSISTANT_ID=replace_me

   # Optional: used by Sentry's Next.js build integration to upload source maps.
   SENTRY_AUTH_TOKEN=replace_me
   ```

   Keep secret keys private and do not commit `.env.local`. The Vapi assistant ID has a code fallback, but set it explicitly for the assistant you want this app to use.

3. Configure Supabase Auth and Polar as described in `SETUP.md` section 6. Sessions are stored in cookies by `@supabase/ssr`; `proxy.ts` refreshes them on each request.

4. Ensure the Supabase `public` schema contains the app's `companions` and `session_history` tables and the expected columns used by `lib/actions/companion.actions.ts`. The app also expects `bookmarks`, described below. Enable RLS and configure policies for the existing tables so each row's `user_id` (or `author`) matches `auth.jwt() ->> 'sub'`, the Supabase user ID. The migrations in `supabase/migrations` add the policies the app needs.

5. Start the development server:

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000`.

## Supabase bookmarks table

The app expects a `public.bookmarks` table with a composite primary key. It stores the Supabase user ID as text and references the companion UUID. Run this once in the Supabase Dashboard's **SQL Editor** for the project used by `.env.local`:

```sql
create table if not exists public.bookmarks (
  user_id text not null,
  companion_id uuid not null references public.companions(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint bookmarks_pkey primary key (user_id, companion_id)
);

alter table public.bookmarks enable row level security;

grant select, insert, delete on public.bookmarks to authenticated;

create policy "Users can read their own bookmarks"
  on public.bookmarks for select to authenticated
  using ((select auth.jwt() ->> 'sub') = user_id);

create policy "Users can create their own bookmarks"
  on public.bookmarks for insert to authenticated
  with check ((select auth.jwt() ->> 'sub') = user_id);

create policy "Users can delete their own bookmarks"
  on public.bookmarks for delete to authenticated
  using ((select auth.jwt() ->> 'sub') = user_id);

notify pgrst, 'reload schema';
```

The policies let a signed-in user read, add, and delete only rows whose `user_id` matches the JWT `sub` claim. No update policy is needed.  Supabase explains grants and RLS in its [RLS guide](https://supabase.com/docs/guides/database/postgres/row-level-security).

## Main routes

- `/` — profile welcome, popular companions, and recent sessions
- `/companions` — companion library
- `/companions/new` — companion builder (limited by plan)
- `/companions/[id]` — companion lesson session
- `/my-journey` — profile, bookmarks, recent sessions, and created companions
- `/pricing` — plans and Polar checkout
- `/settings`, `/settings/account`, `/settings/billing` — preferences, account, plan and billing portal
- `/history`, `/progress` — lesson transcripts and progress reports
- `/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password` — accounts
- `/sentry-test` — development-only button for sending a sample Sentry event

## Billing behavior

Plans are defined in `lib/plans.ts`; paid plans map to Polar products through `POLAR_PRODUCT_*`. `lib/entitlements.ts` turns the learner's active Polar subscription into feature gates:

- Basic: up to 3 created companions and 20 completed sessions per calendar month
- Core: up to 10 created companions and unlimited conversations
- Pro: unlimited companions and conversations

Core and Pro also unlock all saved transcripts and the monthly report; Pro adds the full dashboard, daily reminder emails and priority support. The companion limit counts records authored by the user.

## Waitlist launch

The public waitlist lives at `/waitlist` (`app/(marketing)/waitlist`). It has its own header with no app navigation. Signups are saved by the `joinWaitlist` server action in `lib/actions/waitlist.actions.ts`.

1. Create the table: run `supabase/migrations/20261223000000_create_waitlist.sql` in the Supabase SQL editor (or `supabase db push`). Row level security lets visitors insert and nothing else.
2. Set `NEXT_PUBLIC_APP_URL` to the deployed URL.
3. Set `NEXT_PUBLIC_WAITLIST_MODE=true` to publish only the waitlist. Signed-out visitors are redirected to `/waitlist` from every route except `/sign-in`. Set it to `false` when the app opens.
4. Read signups in the Supabase table editor, table `waitlist`.

`/api/health` returns `{"status":"ok"}` for uptime checks. `.env.example` lists every variable the app reads.

## Sentry test

Start the app with `npm run dev`, open `http://localhost:3000/sentry-test`, and click **Send test error**. This route and its API endpoint are available only in development. The page reports the Sentry event ID and whether the SDK confirmed the flush. Check the matching Sentry project's **Issues** page for the event.

Sentry's `SENTRY_AUTH_TOKEN` is used by the Next.js build integration for source map upload. The application SDK uses the Sentry configuration in `sentry.server.config.ts` and `instrumentation-client.ts`.

## Checks

```bash
npx tsc --noEmit
npm run lint
npm run build
```

For a build-only check that skips Sentry source map upload in PowerShell:

```powershell
$env:SENTRY_AUTH_TOKEN = ''
npm run build
```

## Troubleshooting

- **A table is missing from the schema cache:** confirm the app points to the correct Supabase project, confirm the table is in `public`, and reload the PostgREST schema cache.
- **RLS permission denied:** confirm you are signed in, and that the table grants and policies match the SQL above and in `supabase/migrations`.
- **Next.js says server caches are disabled in development:** browser DevTools may have **Disable cache** enabled, or the request may be a hard refresh. Turn off **Disable cache** when checking normal navigation behavior.
- **Plan still shows Basic after paying:** check the Polar webhook delivery log and `POLAR_WEBHOOK_SECRET`; the plan also refreshes on its own within a few minutes.
- **Vapi cannot start a lesson:** check `NEXT_PUBLIC_VAPI_WEB_TOKEN`, the assistant ID, microphone permission, and the assistant's Vapi configuration.
- **Sentry test does not appear:** check the browser console and server output, confirm the configured Sentry project/DSN, and retry from the development-only test page.
