-- Explicitly minimize Data API grants for user data tables.
-- RLS remains the row-level ownership boundary; grants are the object/operation boundary.

revoke all privileges on table public.usage_events from anon, authenticated;
grant select on table public.usage_events to authenticated;
grant all privileges on table public.usage_events to service_role;

revoke all privileges on table public.ai_rate_limits from anon, authenticated;
grant select on table public.ai_rate_limits to authenticated;
grant all privileges on table public.ai_rate_limits to service_role;

-- Profile edits are limited to user-editable fields. id and updated_at are server-controlled.
revoke all privileges on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant insert (id, display_name, bio) on table public.profiles to authenticated;
grant update (display_name, bio) on table public.profiles to authenticated;
grant all privileges on table public.profiles to service_role;

-- Keep updated_at server-maintained while authenticated users cannot write that column.
create or replace function public.set_profiles_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  new.updated_at := now();
  return new;
end;
$function$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row
execute function public.set_profiles_updated_at();

-- No anonymous reads/writes of these user-specific tables.
