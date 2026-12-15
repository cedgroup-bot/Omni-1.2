-- Make the user-scoped rate-limit RPC work after table write grants are revoked.
-- SECURITY DEFINER is narrowly scoped: caller identity is always auth.uid(),
-- search_path is empty, and all objects are schema-qualified.
create or replace function public.consume_ai_rate_limit()
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  next_count integer;
  current_uid uuid := auth.uid();
begin
  if current_uid is null then
    return false;
  end if;

  insert into public.ai_rate_limits (user_id, window_started_at, request_count, updated_at)
  values (current_uid, now(), 1, now())
  on conflict (user_id) do update
    set window_started_at = case
          when now() - public.ai_rate_limits.window_started_at >= interval '1 minute' then now()
          else public.ai_rate_limits.window_started_at
        end,
        request_count = case
          when now() - public.ai_rate_limits.window_started_at >= interval '1 minute' then 1
          else public.ai_rate_limits.request_count + 1
        end,
        updated_at = now()
  returning request_count into next_count;

  return next_count <= 10;
end;
$function$;

-- Only authenticated users may call it; identity is derived from their JWT.
revoke all on function public.consume_ai_rate_limit() from public;
revoke all on function public.consume_ai_rate_limit() from anon;
grant execute on function public.consume_ai_rate_limit() to authenticated;
grant execute on function public.consume_ai_rate_limit() to service_role;
