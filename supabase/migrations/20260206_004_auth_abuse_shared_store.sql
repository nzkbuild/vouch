begin;

create table if not exists public.auth_abuse_windows (
  bucket text not null check (bucket in ('request', 'failure')),
  key text not null,
  count integer not null default 0 check (count >= 0),
  window_start_ms bigint not null,
  blocked_until_ms bigint not null default 0,
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (bucket, key)
);

create index if not exists idx_auth_abuse_windows_updated_at
  on public.auth_abuse_windows (updated_at);

alter table public.auth_abuse_windows enable row level security;

drop policy if exists service_role_manage_auth_abuse_windows on public.auth_abuse_windows;
create policy service_role_manage_auth_abuse_windows
  on public.auth_abuse_windows
  for all
  to service_role
  using (true)
  with check (true);

create or replace function public.consume_auth_abuse_window(
  p_bucket text,
  p_key text,
  p_now_ms bigint,
  p_window_ms bigint,
  p_max_count integer,
  p_block_duration_ms bigint,
  p_block_on_gte boolean default false
)
returns table (allowed boolean, retry_after_seconds integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.auth_abuse_windows%rowtype;
  v_should_block boolean;
  v_retry_after_seconds integer;
begin
  insert into public.auth_abuse_windows (
    bucket,
    key,
    count,
    window_start_ms,
    blocked_until_ms
  )
  values (
    p_bucket,
    p_key,
    0,
    p_now_ms,
    0
  )
  on conflict (bucket, key) do nothing;

  select *
  into v_row
  from public.auth_abuse_windows
  where bucket = p_bucket
    and key = p_key
  for update;

  if v_row.blocked_until_ms > p_now_ms then
    v_retry_after_seconds := greatest(
      1,
      ceil((v_row.blocked_until_ms - p_now_ms)::numeric / 1000)::integer
    );
    return query select false, v_retry_after_seconds;
    return;
  end if;

  if v_row.blocked_until_ms > 0 and v_row.blocked_until_ms <= p_now_ms then
    v_row.blocked_until_ms := 0;
    v_row.count := 0;
    v_row.window_start_ms := p_now_ms;
  end if;

  if p_now_ms - v_row.window_start_ms >= p_window_ms then
    v_row.window_start_ms := p_now_ms;
    v_row.count := 0;
  end if;

  v_row.count := v_row.count + 1;
  v_should_block := case
    when p_block_on_gte then v_row.count >= p_max_count
    else v_row.count > p_max_count
  end;

  if v_should_block then
    v_row.blocked_until_ms := p_now_ms + p_block_duration_ms;
    v_retry_after_seconds := greatest(
      1,
      ceil((v_row.blocked_until_ms - p_now_ms)::numeric / 1000)::integer
    );
  else
    v_retry_after_seconds := 0;
  end if;

  update public.auth_abuse_windows
  set
    count = v_row.count,
    window_start_ms = v_row.window_start_ms,
    blocked_until_ms = v_row.blocked_until_ms,
    updated_at = timezone('utc', now())
  where bucket = p_bucket
    and key = p_key;

  return query select (not v_should_block), v_retry_after_seconds;
end;
$$;

create or replace function public.get_auth_abuse_block_status(
  p_bucket text,
  p_key text,
  p_now_ms bigint
)
returns table (allowed boolean, retry_after_seconds integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.auth_abuse_windows%rowtype;
begin
  select *
  into v_row
  from public.auth_abuse_windows
  where bucket = p_bucket
    and key = p_key;

  if not found or v_row.blocked_until_ms <= p_now_ms then
    return query select true, 0;
    return;
  end if;

  return query
  select
    false,
    greatest(
      1,
      ceil((v_row.blocked_until_ms - p_now_ms)::numeric / 1000)::integer
    );
end;
$$;

create or replace function public.clear_auth_abuse_window(
  p_bucket text,
  p_key text
)
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.auth_abuse_windows
  where bucket = p_bucket
    and key = p_key;
$$;

revoke all on function public.consume_auth_abuse_window(text, text, bigint, bigint, integer, bigint, boolean) from public, anon, authenticated;
revoke all on function public.get_auth_abuse_block_status(text, text, bigint) from public, anon, authenticated;
revoke all on function public.clear_auth_abuse_window(text, text) from public, anon, authenticated;

grant execute on function public.consume_auth_abuse_window(text, text, bigint, bigint, integer, bigint, boolean) to service_role;
grant execute on function public.get_auth_abuse_block_status(text, text, bigint) to service_role;
grant execute on function public.clear_auth_abuse_window(text, text) to service_role;

commit;
