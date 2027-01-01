-- Optional screenshots on bug reports, stored in a private Storage bucket.
-- Only the server (service role) uploads and creates short-lived view links.
-- Safe to run more than once. Run after 20270101090000_feedback.sql.

alter table public.feedback add column if not exists screenshot_path text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('feedback-screenshots', 'feedback-screenshots', false, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
