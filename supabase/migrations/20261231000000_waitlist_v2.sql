-- Waitlist v2: names, roles, referrals, UTM tracking, email status and unsubscribe.
-- Safe to run more than once. Run it after 20261223000000_create_waitlist.sql
-- in the Supabase SQL editor, or with `supabase db push`.

create extension if not exists citext;
create extension if not exists pgcrypto;

create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email citext not null unique,
  source text not null default 'waitlist-page',
  created_at timestamptz not null default now()
);

alter table public.waitlist
  add column if not exists name text,
  add column if not exists role text,
  add column if not exists referral_code text,
  add column if not exists referred_by text,
  add column if not exists utm_source text,
  add column if not exists utm_medium text,
  add column if not exists utm_campaign text,
  add column if not exists status text not null default 'pending',
  add column if not exists confirmation_sent_at timestamptz,
  add column if not exists unsubscribe_token uuid not null default gen_random_uuid(),
  add column if not exists ip_hash text,
  add column if not exists user_agent text,
  add column if not exists updated_at timestamptz not null default now();

-- Backfill referral codes for rows created before this migration.
update public.waitlist
set referral_code = lower(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))
where referral_code is null;

alter table public.waitlist alter column referral_code set default lower(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
alter table public.waitlist alter column referral_code set not null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'waitlist_referral_code_key') then
    alter table public.waitlist add constraint waitlist_referral_code_key unique (referral_code);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'waitlist_unsubscribe_token_key') then
    alter table public.waitlist add constraint waitlist_unsubscribe_token_key unique (unsubscribe_token);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'waitlist_status_check') then
    alter table public.waitlist add constraint waitlist_status_check
      check (status in ('pending', 'invited', 'joined', 'unsubscribed'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'waitlist_name_length') then
    alter table public.waitlist add constraint waitlist_name_length check (name is null or char_length(name) <= 80);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'waitlist_role_check') then
    alter table public.waitlist add constraint waitlist_role_check
      check (role is null or role in ('student', 'parent', 'teacher', 'professional', 'school', 'other'));
  end if;
end $$;

create index if not exists waitlist_created_at_idx on public.waitlist (created_at);
create index if not exists waitlist_referred_by_idx on public.waitlist (referred_by);
create index if not exists waitlist_ip_hash_created_idx on public.waitlist (ip_hash, created_at);

-- Keep updated_at current.
create or replace function public.waitlist_touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists waitlist_touch_updated_at on public.waitlist;
create trigger waitlist_touch_updated_at
  before update on public.waitlist
  for each row execute function public.waitlist_touch_updated_at();

-- Row level security ---------------------------------------------------------
-- The app writes and reads the waitlist on the server with the service role key,
-- which bypasses RLS. The public (anon) and signed-in (authenticated) roles get
-- one narrow policy: insert a fresh 'pending' row. They can never read, update
-- or delete rows, so nobody can download the email list through the public API.

alter table public.waitlist enable row level security;
alter table public.waitlist force row level security;

drop policy if exists "Anyone can join the waitlist" on public.waitlist;
create policy "Anyone can join the waitlist"
  on public.waitlist
  for insert
  to anon, authenticated
  with check (
    status = 'pending'
    and confirmation_sent_at is null
    and char_length(email::text) between 3 and 254
  );

revoke all on public.waitlist from anon, authenticated;
grant insert (email, name, role, source, referred_by, utm_source, utm_medium, utm_campaign)
  on public.waitlist to anon, authenticated;

notify pgrst, 'reload schema';
