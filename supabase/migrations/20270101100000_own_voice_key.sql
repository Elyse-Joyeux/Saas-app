-- Marks lessons that ran on the learner's own Vapi key. Those lessons don't
-- count toward the Basic plan's monthly conversation limit. Safe to re-run.
alter table public.session_history
  add column if not exists own_voice_key boolean not null default false;
