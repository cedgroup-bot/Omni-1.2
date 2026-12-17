-- AI usage accounting and rate-limit state must be written by trusted server code only.
-- Keep owner-scoped SELECT policies for a user's own usage records and rate-limit view.
-- Explicitly remove broad table privileges too: RLS does not protect TRUNCATE,
-- and grants should not rely on the absence of a policy for denied operations.

drop policy if exists ai_rate_limits_insert_own on public.ai_rate_limits;
drop policy if exists ai_rate_limits_update_own on public.ai_rate_limits;
drop policy if exists usage_events_insert_own on public.usage_events;

revoke all privileges on table public.ai_rate_limits from anon, authenticated;
revoke all privileges on table public.usage_events from anon, authenticated;
revoke all privileges on table public.profiles from anon, authenticated;

-- Authenticated users can read only their own rows through existing SELECT RLS policies.
grant select on table public.ai_rate_limits to authenticated;
grant select on table public.usage_events to authenticated;
grant select on table public.profiles to authenticated;

-- Allow a user to create their own basic profile; immutable/system fields are not writable.
grant insert (id, display_name, bio) on table public.profiles to authenticated;
grant update (display_name, bio) on table public.profiles to authenticated;
