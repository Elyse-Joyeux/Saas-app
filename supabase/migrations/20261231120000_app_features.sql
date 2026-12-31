-- App features: saved lesson transcripts, learning preferences and reminders,
-- and owner edit/delete for companions. Safe to run more than once.
-- Run in the Supabase SQL editor after the earlier migrations.
--
-- These policies assume Clerk is set up as a Supabase third-party auth provider,
-- so auth.jwt() ->> 'sub' is the Clerk user id (as in the bookmarks table).

-- 1. Lesson history: keep the transcript and length of each lesson --------------
alter table public.session_history
  add column if not exists transcript jsonb,
  add column if not exists duration_seconds integer,
  add column if not exists message_count integer;

-- RLS is left as it is on this existing table; these policies apply when it is on.

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'session_history' and policyname = 'Users can read their own lessons') then
    create policy "Users can read their own lessons" on public.session_history
      for select to authenticated using ((select auth.jwt() ->> 'sub') = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'session_history' and policyname = 'Users can save their own lessons') then
    create policy "Users can save their own lessons" on public.session_history
      for insert to authenticated with check ((select auth.jwt() ->> 'sub') = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'session_history' and policyname = 'Users can delete their own lessons') then
    create policy "Users can delete their own lessons" on public.session_history
      for delete to authenticated using ((select auth.jwt() ->> 'sub') = user_id);
  end if;
end $$;

grant select, insert, delete on public.session_history to authenticated;

-- 2. Companions: authors can edit and delete their own -------------------------
-- RLS is left as it is on this existing table; these policies apply when it is on.

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'companions' and policyname = 'Authors can update their companions') then
    create policy "Authors can update their companions" on public.companions
      for update to authenticated
      using ((select auth.jwt() ->> 'sub') = author)
      with check ((select auth.jwt() ->> 'sub') = author);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'companions' and policyname = 'Authors can delete their companions') then
    create policy "Authors can delete their companions" on public.companions
      for delete to authenticated using ((select auth.jwt() ->> 'sub') = author);
  end if;
end $$;

grant update, delete on public.companions to authenticated;

-- 3. Learning preferences and reminders ----------------------------------------
create table if not exists public.user_preferences (
  user_id text primary key,
  default_voice text not null default 'female' check (default_voice in ('male', 'female')),
  default_style text not null default 'casual' check (default_style in ('casual', 'formal')),
  default_duration integer not null default 15 check (default_duration between 1 and 120),
  weekly_goal integer not null default 3 check (weekly_goal between 1 and 21),
  daily_reminder boolean not null default false,
  reminder_hour integer not null default 18 check (reminder_hour between 0 and 23),
  timezone text not null default 'UTC',
  product_updates boolean not null default true,
  last_reminder_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_preferences enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'user_preferences' and policyname = 'Users manage their own preferences') then
    create policy "Users manage their own preferences" on public.user_preferences
      for all to authenticated
      using ((select auth.jwt() ->> 'sub') = user_id)
      with check ((select auth.jwt() ->> 'sub') = user_id);
  end if;
end $$;

grant select, insert, update, delete on public.user_preferences to authenticated;

create index if not exists user_preferences_reminder_idx on public.user_preferences (daily_reminder, reminder_hour);

notify pgrst, 'reload schema';
