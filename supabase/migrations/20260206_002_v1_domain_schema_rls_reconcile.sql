begin;

create extension if not exists pgcrypto;

do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'app_role'
  ) then
    create type public.app_role as enum ('player', 'organizer', 'scout', 'admin');
  end if;
end
$$;

do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'team_member_role'
  ) then
    create type public.team_member_role as enum ('captain', 'player', 'manager');
  end if;
end
$$;

do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'tournament_status'
  ) then
    create type public.tournament_status as enum (
      'draft',
      'registration_open',
      'registration_closed',
      'in_progress',
      'completed',
      'cancelled'
    );
  end if;
end
$$;

do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'tournament_bracket_type'
  ) then
    create type public.tournament_bracket_type as enum ('single_elimination', 'double_elimination');
  end if;
end
$$;

do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'registration_status'
  ) then
    create type public.registration_status as enum ('pending', 'approved', 'rejected', 'withdrawn');
  end if;
end
$$;

do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'match_status'
  ) then
    create type public.match_status as enum ('scheduled', 'in_progress', 'completed', 'forfeit');
  end if;
end
$$;

alter table public.profiles add column if not exists country_code char(2);
alter table public.profiles add column if not exists mlbb_player_tag text;
alter table public.profiles add column if not exists bio text;
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists updated_at timestamptz not null default timezone('utc', now());

create table if not exists public.user_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null default 'player',
  assigned_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

insert into public.user_roles (user_id, role)
select
  p.id,
  case
    when p.role = 'organizer' then 'organizer'::public.app_role
    else 'player'::public.app_role
  end
from public.profiles p
on conflict (user_id) do nothing;

create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text check (char_length(description) <= 1000),
  region text not null default 'MY',
  is_verified boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  member_role public.team_member_role not null default 'player',
  joined_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (team_id, user_id)
);

alter table public.tournaments add column if not exists organizer_user_id uuid references auth.users (id) on delete cascade;
alter table public.tournaments add column if not exists title text;
alter table public.tournaments add column if not exists slug text;
alter table public.tournaments add column if not exists game text not null default 'MLBB';
alter table public.tournaments add column if not exists region text not null default 'MY';
alter table public.tournaments add column if not exists bracket_type public.tournament_bracket_type not null default 'single_elimination';
alter table public.tournaments add column if not exists max_teams integer not null default 16;
alter table public.tournaments add column if not exists registration_opens_at timestamptz;
alter table public.tournaments add column if not exists registration_closes_at timestamptz;
alter table public.tournaments add column if not exists starts_at timestamptz;
alter table public.tournaments add column if not exists ends_at timestamptz;
alter table public.tournaments add column if not exists prize_pool_cents bigint not null default 0;
alter table public.tournaments add column if not exists currency char(3) not null default 'MYR';
alter table public.tournaments add column if not exists rules text;
alter table public.tournaments add column if not exists is_featured boolean not null default false;
alter table public.tournaments add column if not exists updated_at timestamptz not null default timezone('utc', now());

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'tournaments'
      and column_name = 'organizer_id'
  ) then
    update public.tournaments
    set organizer_user_id = organizer_id
    where organizer_user_id is null;
  end if;
end
$$;

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'tournaments'
      and column_name = 'name'
  ) then
    update public.tournaments
    set title = name
    where title is null;
  end if;
end
$$;

update public.tournaments
set title = concat('Tournament ', left(id::text, 8))
where title is null;

update public.tournaments
set slug = concat('tournament-', id::text)
where slug is null;

update public.tournaments
set starts_at = start_at
where starts_at is null
  and start_at is not null;

update public.tournaments
set registration_opens_at = registration_start_at
where registration_opens_at is null
  and registration_start_at is not null;

update public.tournaments
set registration_closes_at = registration_end_at
where registration_closes_at is null
  and registration_end_at is not null;

update public.tournaments
set max_teams = slots_total
where slots_total is not null
  and max_teams = 16;

update public.tournaments
set rules = contact_info
where rules is null
  and contact_info is not null;

alter table public.tournaments
  alter column title set not null;

alter table public.tournaments
  alter column slug set not null;

create unique index if not exists idx_tournaments_slug_unique on public.tournaments (slug);

create table if not exists public.tournament_registrations (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments (id) on delete cascade,
  team_id uuid not null references public.teams (id) on delete cascade,
  status public.registration_status not null default 'pending',
  submitted_by_user_id uuid references auth.users (id) on delete set null,
  checked_in_at timestamptz,
  notes text check (char_length(notes) <= 1000),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (tournament_id, team_id)
);

create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments (id) on delete cascade,
  round_number integer not null check (round_number >= 1),
  bracket_side text not null default 'main' check (bracket_side in ('main', 'upper', 'lower', 'grand_final')),
  match_number integer not null check (match_number >= 1),
  team_a_id uuid references public.teams (id) on delete set null,
  team_b_id uuid references public.teams (id) on delete set null,
  winner_team_id uuid references public.teams (id) on delete set null,
  status public.match_status not null default 'scheduled',
  scheduled_at timestamptz,
  started_at timestamptz,
  ended_at timestamptz,
  reported_by_user_id uuid references auth.users (id) on delete set null,
  score_json jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (tournament_id, bracket_side, round_number, match_number)
);

create table if not exists public.scout_lists (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  description text check (char_length(description) <= 500),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (owner_user_id, name)
);

create table if not exists public.scout_list_entries (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.scout_lists (id) on delete cascade,
  player_user_id uuid not null references auth.users (id) on delete cascade,
  note text check (char_length(note) <= 1000),
  rating smallint check (rating between 1 and 5),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (list_id, player_user_id)
);

create table if not exists public.scout_notes (
  id uuid primary key default gen_random_uuid(),
  scout_user_id uuid not null references auth.users (id) on delete cascade,
  player_user_id uuid not null references auth.users (id) on delete cascade,
  tournament_id uuid references public.tournaments (id) on delete set null,
  note text not null check (char_length(note) between 1 and 2000),
  rating smallint check (rating between 1 and 5),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (scout_user_id, player_user_id, tournament_id)
);

create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  actor_user_id uuid references auth.users (id) on delete set null,
  entity_type text not null,
  entity_id text not null,
  action text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_profiles_mlbb_player_tag on public.profiles (mlbb_player_tag);
create index if not exists idx_user_roles_role on public.user_roles (role);
create index if not exists idx_teams_owner on public.teams (owner_user_id);
create index if not exists idx_team_members_user on public.team_members (user_id);
create index if not exists idx_tournaments_status_region on public.tournaments (status, region);
create index if not exists idx_tournaments_organizer_user on public.tournaments (organizer_user_id);
create index if not exists idx_tournament_registrations_tournament on public.tournament_registrations (tournament_id, status);
create index if not exists idx_matches_tournament_round on public.matches (tournament_id, round_number, bracket_side);
create index if not exists idx_scout_lists_owner on public.scout_lists (owner_user_id);
create index if not exists idx_scout_notes_player on public.scout_notes (player_user_id, created_at desc);
create index if not exists idx_audit_logs_actor_created on public.audit_logs (actor_user_id, created_at desc);
create index if not exists idx_audit_logs_entity on public.audit_logs (entity_type, entity_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role::text from public.user_roles where user_id = auth.uid()), 'player');
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_user_role() = 'admin';
$$;

create or replace function public.is_team_manager(team_uuid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    exists (
      select 1
      from public.teams t
      where t.id = team_uuid
        and t.owner_user_id = auth.uid()
    )
    or exists (
      select 1
      from public.team_members tm
      where tm.team_id = team_uuid
        and tm.user_id = auth.uid()
        and tm.member_role in ('captain', 'manager')
    );
$$;

create or replace function public.can_manage_tournament(tournament_uuid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.tournaments t
    where t.id = tournament_uuid
      and coalesce(t.organizer_user_id, t.organizer_id) = auth.uid()
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role, display_name)
  values (
    new.id,
    'player',
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'player'
    )
  )
  on conflict (id) do update
  set display_name = coalesce(public.profiles.display_name, excluded.display_name);

  insert into public.user_roles (user_id, role)
  values (new.id, 'player')
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

insert into public.profiles (id, role, display_name)
select
  u.id,
  'player',
  coalesce(
    nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
    'player'
  )
from auth.users u
on conflict (id) do nothing;

insert into public.user_roles (user_id, role)
select
  u.id,
  'player'::public.app_role
from auth.users u
on conflict (user_id) do nothing;

alter table public.user_roles enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.tournament_registrations enable row level security;
alter table public.matches enable row level security;
alter table public.scout_lists enable row level security;
alter table public.scout_list_entries enable row level security;
alter table public.scout_notes enable row level security;
alter table public.audit_logs enable row level security;

create policy user_roles_select_self_or_admin_v1
on public.user_roles
for select
using (auth.uid() = user_id or public.is_admin());

create policy user_roles_insert_admin_only_v1
on public.user_roles
for insert
with check (public.is_admin());

create policy user_roles_update_admin_only_v1
on public.user_roles
for update
using (public.is_admin())
with check (public.is_admin());

create policy user_roles_delete_admin_only_v1
on public.user_roles
for delete
using (public.is_admin());

create policy teams_select_all_v1
on public.teams
for select
using (true);

create policy teams_insert_owner_only_v1
on public.teams
for insert
with check (auth.uid() = owner_user_id);

create policy teams_update_owner_or_admin_v1
on public.teams
for update
using (auth.uid() = owner_user_id or public.is_admin())
with check (auth.uid() = owner_user_id or public.is_admin());

create policy teams_delete_owner_or_admin_v1
on public.teams
for delete
using (auth.uid() = owner_user_id or public.is_admin());

create policy team_members_select_all_v1
on public.team_members
for select
using (true);

create policy team_members_insert_team_manager_or_admin_v1
on public.team_members
for insert
with check (public.is_admin() or public.is_team_manager(team_id));

create policy team_members_update_team_manager_or_admin_v1
on public.team_members
for update
using (public.is_admin() or public.is_team_manager(team_id))
with check (public.is_admin() or public.is_team_manager(team_id));

create policy team_members_delete_team_manager_or_self_or_admin_v1
on public.team_members
for delete
using (public.is_admin() or public.is_team_manager(team_id) or auth.uid() = user_id);

create policy tournaments_insert_organizer_or_admin_v1
on public.tournaments
for insert
with check (
  coalesce(organizer_user_id, organizer_id) = auth.uid()
  and public.current_user_role() in ('organizer', 'admin')
);

create policy tournaments_update_organizer_or_admin_v1
on public.tournaments
for update
using (public.is_admin() or public.can_manage_tournament(id))
with check (public.is_admin() or coalesce(organizer_user_id, organizer_id) = auth.uid());

create policy tournaments_delete_organizer_or_admin_v1
on public.tournaments
for delete
using (public.is_admin() or public.can_manage_tournament(id));

create policy tournament_registrations_select_all_v1
on public.tournament_registrations
for select
using (true);

create policy tournament_registrations_insert_team_manager_or_admin_v1
on public.tournament_registrations
for insert
with check (
  public.is_admin()
  or (
    public.is_team_manager(team_id)
    and exists (
      select 1
      from public.tournaments t
      where t.id = tournament_id
    )
  )
);

create policy tournament_registrations_update_tournament_manager_or_admin_v1
on public.tournament_registrations
for update
using (public.is_admin() or public.can_manage_tournament(tournament_id))
with check (public.is_admin() or public.can_manage_tournament(tournament_id));

create policy tournament_registrations_delete_tournament_manager_or_admin_v1
on public.tournament_registrations
for delete
using (public.is_admin() or public.can_manage_tournament(tournament_id));

create policy matches_select_all_v1
on public.matches
for select
using (true);

create policy matches_insert_tournament_manager_or_admin_v1
on public.matches
for insert
with check (public.is_admin() or public.can_manage_tournament(tournament_id));

create policy matches_update_tournament_manager_or_admin_v1
on public.matches
for update
using (public.is_admin() or public.can_manage_tournament(tournament_id))
with check (public.is_admin() or public.can_manage_tournament(tournament_id));

create policy matches_delete_tournament_manager_or_admin_v1
on public.matches
for delete
using (public.is_admin() or public.can_manage_tournament(tournament_id));

create policy scout_lists_select_owner_or_admin_v1
on public.scout_lists
for select
using (public.is_admin() or owner_user_id = auth.uid());

create policy scout_lists_insert_owner_scout_or_admin_v1
on public.scout_lists
for insert
with check (
  owner_user_id = auth.uid()
  and public.current_user_role() in ('scout', 'admin')
);

create policy scout_lists_update_owner_or_admin_v1
on public.scout_lists
for update
using (public.is_admin() or owner_user_id = auth.uid())
with check (public.is_admin() or owner_user_id = auth.uid());

create policy scout_lists_delete_owner_or_admin_v1
on public.scout_lists
for delete
using (public.is_admin() or owner_user_id = auth.uid());

create policy scout_list_entries_select_owner_or_admin_v1
on public.scout_list_entries
for select
using (
  public.is_admin()
  or exists (
    select 1
    from public.scout_lists sl
    where sl.id = list_id
      and sl.owner_user_id = auth.uid()
  )
);

create policy scout_list_entries_insert_owner_or_admin_v1
on public.scout_list_entries
for insert
with check (
  public.is_admin()
  or exists (
    select 1
    from public.scout_lists sl
    where sl.id = list_id
      and sl.owner_user_id = auth.uid()
  )
);

create policy scout_list_entries_update_owner_or_admin_v1
on public.scout_list_entries
for update
using (
  public.is_admin()
  or exists (
    select 1
    from public.scout_lists sl
    where sl.id = list_id
      and sl.owner_user_id = auth.uid()
  )
)
with check (
  public.is_admin()
  or exists (
    select 1
    from public.scout_lists sl
    where sl.id = list_id
      and sl.owner_user_id = auth.uid()
  )
);

create policy scout_list_entries_delete_owner_or_admin_v1
on public.scout_list_entries
for delete
using (
  public.is_admin()
  or exists (
    select 1
    from public.scout_lists sl
    where sl.id = list_id
      and sl.owner_user_id = auth.uid()
  )
);

create policy scout_notes_select_owner_or_admin_v1
on public.scout_notes
for select
using (public.is_admin() or scout_user_id = auth.uid());

create policy scout_notes_insert_owner_scout_or_admin_v1
on public.scout_notes
for insert
with check (
  scout_user_id = auth.uid()
  and public.current_user_role() in ('scout', 'admin')
);

create policy scout_notes_update_owner_or_admin_v1
on public.scout_notes
for update
using (public.is_admin() or scout_user_id = auth.uid())
with check (public.is_admin() or scout_user_id = auth.uid());

create policy scout_notes_delete_owner_or_admin_v1
on public.scout_notes
for delete
using (public.is_admin() or scout_user_id = auth.uid());

create policy audit_logs_select_admin_only_v1
on public.audit_logs
for select
using (public.is_admin());

create policy audit_logs_insert_actor_or_admin_v1
on public.audit_logs
for insert
with check (
  public.is_admin()
  or (
    actor_user_id = auth.uid()
    and public.current_user_role() in ('organizer', 'admin')
  )
);

commit;
