-- Enforce server-only writes for usage accounting.
-- Browser-authenticated clients may read only their own usage rows; only trusted
-- server code using the service_role key may create or mutate usage events.

alter table public.usage_events enable row level security;

drop policy if exists usage_events_insert_own on public.usage_events;

revoke all privileges on table public.usage_events from anon, authenticated;
grant select on table public.usage_events to authenticated;

-- Keep ownership-scoped reads for signed-in users.
drop policy if exists usage_events_select_own on public.usage_events;
create policy usage_events_select_own
  on public.usage_events
  for select
  to authenticated
  using ((select auth.uid()) = user_id);
