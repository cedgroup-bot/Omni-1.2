-- AI usage accounting and rate-limit state must be written by trusted server code only.
-- Keep owner-scoped SELECT policies for a user's own usage records and rate-limit view.

drop policy if exists ai_rate_limits_insert_own on public.ai_rate_limits;
drop policy if exists ai_rate_limits_update_own on public.ai_rate_limits;

drop policy if exists usage_events_insert_own on public.usage_events;
