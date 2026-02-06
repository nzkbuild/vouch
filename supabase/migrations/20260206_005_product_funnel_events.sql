begin;

create table if not exists public.product_funnel_events (
  id bigint generated always as identity primary key,
  event_name text not null check (char_length(event_name) between 3 and 80),
  source text not null default 'web' check (char_length(source) between 2 and 64),
  path text,
  user_id uuid references auth.users (id) on delete set null,
  anonymous_id text,
  properties jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_product_funnel_events_event_created
  on public.product_funnel_events (event_name, created_at desc);

create index if not exists idx_product_funnel_events_user_created
  on public.product_funnel_events (user_id, created_at desc);

alter table public.product_funnel_events enable row level security;

drop policy if exists product_funnel_events_insert_authenticated on public.product_funnel_events;
create policy product_funnel_events_insert_authenticated
  on public.product_funnel_events
  for insert
  to authenticated
  with check (
    user_id is null
    or user_id = auth.uid()
  );

drop policy if exists product_funnel_events_select_own on public.product_funnel_events;
create policy product_funnel_events_select_own
  on public.product_funnel_events
  for select
  to authenticated
  using (user_id = auth.uid());

commit;
