-- Feedback inbox: bug reports, improvement ideas, feature requests and praise.
-- Safe to run more than once. Only the server (service role) reads or writes it;
-- learners send feedback through the app, admins read it at /admin/feedback.

create extension if not exists pgcrypto;

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  user_id text,
  email text,
  name text,
  kind text not null default 'feedback',
  title text not null,
  message text not null,
  rating smallint,
  page_url text,
  user_agent text,
  plan text,
  status text not null default 'new',
  admin_note text
);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'feedback_kind_check') then
    alter table public.feedback add constraint feedback_kind_check
      check (kind in ('bug', 'improvement', 'feature', 'praise', 'other'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'feedback_status_check') then
    alter table public.feedback add constraint feedback_status_check
      check (status in ('new', 'planned', 'in_progress', 'done', 'wont_fix'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'feedback_rating_check') then
    alter table public.feedback add constraint feedback_rating_check
      check (rating is null or rating between 1 and 5);
  end if;
end $$;

create index if not exists feedback_created_at_idx on public.feedback (created_at desc);
create index if not exists feedback_status_idx on public.feedback (status);

-- No policies: with RLS on, only the service role can touch this table.
alter table public.feedback enable row level security;
