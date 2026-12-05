create table public.brand_studio_shares (
  token uuid primary key,
  kind text not null check (kind in ('team', 'comparison')),
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and payload ? 'kind' and payload->>'kind' = kind),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 days')
);

create table public.brand_studio_quota (
  bucket text not null,
  window_start timestamp not null,
  calls integer not null check (calls > 0),
  primary key (bucket, window_start)
);

alter table public.brand_studio_shares enable row level security;
alter table public.brand_studio_quota enable row level security;
revoke all on public.brand_studio_shares, public.brand_studio_quota from public, anon, authenticated;
grant select, insert on public.brand_studio_shares to service_role;
grant select, insert, update on public.brand_studio_quota to service_role;

create function public.reserve_brand_studio_quota(identity_hash text, action_name text)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  studio_now timestamp := clock_timestamp() at time zone 'UTC';
  hourly_limit integer;
  daily_limit integer;
begin
  if identity_hash is null or identity_hash !~ '^[0-9a-f]{64}$'
      or action_name is null or action_name not in ('generation', 'share') then
    return false;
  end if;

  hourly_limit := case when action_name = 'generation' then 18 else 24 end;
  daily_limit := case when action_name = 'generation' then 800 else 1200 end;

  insert into public.brand_studio_quota (bucket, window_start, calls)
  values (action_name || ':' || identity_hash, date_trunc('hour', studio_now), 1)
  on conflict (bucket, window_start) do update
    set calls = brand_studio_quota.calls + 1 where brand_studio_quota.calls < hourly_limit;
  if not found then
    return false;
  end if;

  insert into public.brand_studio_quota (bucket, window_start, calls)
  values (action_name || ':global', date_trunc('day', studio_now), 1)
  on conflict (bucket, window_start) do update
    set calls = brand_studio_quota.calls + 1 where brand_studio_quota.calls < daily_limit;
  if not found then
    raise exception using errcode = 'P0001', message = 'Brand studio daily quota exceeded';
  end if;

  return true;
exception
  when raise_exception then
    -- A denied daily reservation also rolls back its hourly increment.
    return false;
end;
$$;

revoke all on function public.reserve_brand_studio_quota(text, text) from public, anon, authenticated;
grant execute on function public.reserve_brand_studio_quota(text, text) to service_role;
