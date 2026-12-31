-- Waitlist signups from the public /waitlist page.
-- Run in the Supabase SQL editor, or with `supabase db push`.

create extension if not exists citext;

create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email citext not null unique,
  source text not null default 'waitlist-page',
  created_at timestamptz not null default now(),
  constraint waitlist_email_length check (char_length(email::text) between 3 and 254)
);

alter table public.waitlist enable row level security;

-- Visitors may add themselves. Nobody can read, change or delete rows through
-- the public API; use the Supabase dashboard or a service role key to export.
drop policy if exists "Anyone can join the waitlist" on public.waitlist;
create policy "Anyone can join the waitlist"
  on public.waitlist
  for insert
  to anon, authenticated
  with check (true);

revoke all on public.waitlist from anon, authenticated;
grant insert on public.waitlist to anon, authenticated;

notify pgrst, 'reload schema';
