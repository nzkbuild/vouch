begin;

create extension if not exists pgcrypto;

create type public.app_role as enum ('player', 'organizer', 'scout', 'admin');
create type public.team_member_role as enum ('captain', 'player', 'manager');
create type public.tournament_status as enum (
  'draft',
  'registration_open',
  'registration_closed',
  'in_progress',
  'completed',
  'cancelled'
);
create type public.tournament_bracket_type as enum ('single_elimination', 'double_elimination');
create type public.registration_status as enum ('pending', 'approved', 'rejected', 'withdrawn');
create type public.match_status as enum ('scheduled', 'in_progress', 'completed', 'forfeit');

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 60),
  country_code char(2),
  mlbb_player_tag text,
  bio text check (char_length(bio) <= 500),
  avatar_url text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.user_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null default 'player',
  assigned_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.teams (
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

create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  member_role public.team_member_role not null default 'player',
  joined_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (team_id, user_id)
);

create table public.tournaments (
  id uuid primary key default gen_random_uuid(),
  organizer_user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  game text not null default 'MLBB',
  region text not null default 'MY',
  status public.tournament_status not null default 'draft',
  bracket_type public.tournament_bracket_type not null default 'single_elimination',
  max_teams integer not null default 16 check (max_teams between 2 and 512),
  registration_opens_at timestamptz,
  registration_closes_at timestamptz,
  starts_at timestamptz,
  ends_at timestamptz,
  prize_pool_cents bigint not null default 0 check (prize_pool_cents >= 0),
  currency char(3) not null default 'MYR',
  rules text,
  is_featured boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (
    registration_closes_at is null
    or registration_opens_at is null
    or registration_closes_at >= registration_opens_at
  ),
  check (
    starts_at is null
    or registration_closes_at is null
    or starts_at >= registration_closes_at
  ),
  check (ends_at is null or starts_at is null or ends_at >= starts_at)
);

create table public.tournament_registrations (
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

create table public.matches (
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
  unique (tournament_id, bracket_side, round_number, match_number),
  check (winner_team_id is null or winner_team_id = team_a_id or winner_team_id = team_b_id),
  check (ended_at is null or started_at is null or ended_at >= started_at)
);

create table public.scout_lists (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  description text check (char_length(description) <= 500),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (owner_user_id, name)
);

create table public.scout_list_entries (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.scout_lists (id) on delete cascade,
  player_user_id uuid not null references auth.users (id) on delete cascade,
  note text check (char_length(note) <= 1000),
  rating smallint check (rating between 1 and 5),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (list_id, player_user_id)
);

create table public.scout_notes (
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

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_user_id uuid references auth.users (id) on delete set null,
  entity_type text not null,
  entity_id text not null,
  action text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index idx_profiles_mlbb_player_tag on public.profiles (mlbb_player_tag);
create index idx_user_roles_role on public.user_roles (role);
create index idx_teams_owner on public.teams (owner_user_id);
create index idx_team_members_user on public.team_members (user_id);
create index idx_tournaments_status_region on public.tournaments (status, region);
create index idx_tournaments_organizer on public.tournaments (organizer_user_id);
create index idx_tournament_registrations_tournament on public.tournament_registrations (tournament_id, status);
create index idx_matches_tournament_round on public.matches (tournament_id, round_number, bracket_side);
create index idx_scout_lists_owner on public.scout_lists (owner_user_id);
create index idx_scout_notes_player on public.scout_notes (player_user_id, created_at desc);
create index idx_audit_logs_actor_created on public.audit_logs (actor_user_id, created_at desc);
create index idx_audit_logs_entity on public.audit_logs (entity_type, entity_id);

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
      and t.organizer_user_id = auth.uid()
  );
$$;

create or replace function public.prevent_team_owner_transfer()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.owner_user_id is distinct from new.owner_user_id and not public.is_admin() then
    raise exception 'Owner transfer is restricted to admin actions.';
  end if;
  return new;
end;
$$;

create or replace function public.prevent_tournament_organizer_transfer()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.organizer_user_id is distinct from new.organizer_user_id and not public.is_admin() then
    raise exception 'Organizer transfer is restricted to admin actions.';
  end if;
  return new;
end;
$$;

create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute procedure public.set_updated_at();

create trigger trg_user_roles_updated_at
before update on public.user_roles
for each row execute procedure public.set_updated_at();

create trigger trg_teams_updated_at
before update on public.teams
for each row execute procedure public.set_updated_at();

create trigger trg_team_members_updated_at
before update on public.team_members
for each row execute procedure public.set_updated_at();

create trigger trg_tournaments_updated_at
before update on public.tournaments
for each row execute procedure public.set_updated_at();

create trigger trg_tournament_registrations_updated_at
before update on public.tournament_registrations
for each row execute procedure public.set_updated_at();

create trigger trg_matches_updated_at
before update on public.matches
for each row execute procedure public.set_updated_at();

create trigger trg_scout_lists_updated_at
before update on public.scout_lists
for each row execute procedure public.set_updated_at();

create trigger trg_scout_list_entries_updated_at
before update on public.scout_list_entries
for each row execute procedure public.set_updated_at();

create trigger trg_scout_notes_updated_at
before update on public.scout_notes
for each row execute procedure public.set_updated_at();

create trigger trg_prevent_team_owner_transfer
before update on public.teams
for each row execute procedure public.prevent_team_owner_transfer();

create trigger trg_prevent_tournament_organizer_transfer
before update on public.tournaments
for each row execute procedure public.prevent_tournament_organizer_transfer();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, display_name)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'player'
    )
  )
  on conflict (user_id) do nothing;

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

insert into public.profiles (user_id, display_name)
select
  u.id,
  coalesce(
    nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
    'player'
  )
from auth.users u
on conflict (user_id) do nothing;

insert into public.user_roles (user_id, role)
select u.id, 'player'
from auth.users u
on conflict (user_id) do nothing;

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.tournaments enable row level security;
alter table public.tournament_registrations enable row level security;
alter table public.matches enable row level security;
alter table public.scout_lists enable row level security;
alter table public.scout_list_entries enable row level security;
alter table public.scout_notes enable row level security;
alter table public.audit_logs enable row level security;

create policy profiles_select_all
on public.profiles
for select
using (true);

create policy profiles_insert_self
on public.profiles
for insert
with check (auth.uid() = user_id);

create policy profiles_update_self_or_admin
on public.profiles
for update
using (auth.uid() = user_id or public.is_admin())
with check (auth.uid() = user_id or public.is_admin());

create policy profiles_delete_admin_only
on public.profiles
for delete
using (public.is_admin());

create policy user_roles_select_self_or_admin
on public.user_roles
for select
using (auth.uid() = user_id or public.is_admin());

create policy user_roles_insert_admin_only
on public.user_roles
for insert
with check (public.is_admin());

create policy user_roles_update_admin_only
on public.user_roles
for update
using (public.is_admin())
with check (public.is_admin());

create policy user_roles_delete_admin_only
on public.user_roles
for delete
using (public.is_admin());

create policy teams_select_all
on public.teams
for select
using (true);

create policy teams_insert_owner_only
on public.teams
for insert
with check (auth.uid() = owner_user_id);

create policy teams_update_owner_or_admin
on public.teams
for update
using (auth.uid() = owner_user_id or public.is_admin())
with check (auth.uid() = owner_user_id or public.is_admin());

create policy teams_delete_owner_or_admin
on public.teams
for delete
using (auth.uid() = owner_user_id or public.is_admin());

create policy team_members_select_all
on public.team_members
for select
using (true);

create policy team_members_insert_team_manager_or_admin
on public.team_members
for insert
with check (public.is_admin() or public.is_team_manager(team_id));

create policy team_members_update_team_manager_or_admin
on public.team_members
for update
using (public.is_admin() or public.is_team_manager(team_id))
with check (public.is_admin() or public.is_team_manager(team_id));

create policy team_members_delete_team_manager_or_self_or_admin
on public.team_members
for delete
using (public.is_admin() or public.is_team_manager(team_id) or auth.uid() = user_id);

create policy tournaments_select_all
on public.tournaments
for select
using (true);

create policy tournaments_insert_organizer_or_admin
on public.tournaments
for insert
with check (
  organizer_user_id = auth.uid()
  and public.current_user_role() in ('organizer', 'admin')
);

create policy tournaments_update_organizer_or_admin
on public.tournaments
for update
using (public.is_admin() or public.can_manage_tournament(id))
with check (public.is_admin() or organizer_user_id = auth.uid());

create policy tournaments_delete_organizer_or_admin
on public.tournaments
for delete
using (public.is_admin() or public.can_manage_tournament(id));

create policy tournament_registrations_select_all
on public.tournament_registrations
for select
using (true);

create policy tournament_registrations_insert_team_manager_or_admin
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
        and t.status = 'registration_open'
    )
  )
);

create policy tournament_registrations_update_tournament_manager_or_admin
on public.tournament_registrations
for update
using (public.is_admin() or public.can_manage_tournament(tournament_id))
with check (public.is_admin() or public.can_manage_tournament(tournament_id));

create policy tournament_registrations_delete_tournament_manager_or_admin
on public.tournament_registrations
for delete
using (public.is_admin() or public.can_manage_tournament(tournament_id));

create policy matches_select_all
on public.matches
for select
using (true);

create policy matches_insert_tournament_manager_or_admin
on public.matches
for insert
with check (public.is_admin() or public.can_manage_tournament(tournament_id));

create policy matches_update_tournament_manager_or_admin
on public.matches
for update
using (public.is_admin() or public.can_manage_tournament(tournament_id))
with check (public.is_admin() or public.can_manage_tournament(tournament_id));

create policy matches_delete_tournament_manager_or_admin
on public.matches
for delete
using (public.is_admin() or public.can_manage_tournament(tournament_id));

create policy scout_lists_select_owner_or_admin
on public.scout_lists
for select
using (public.is_admin() or owner_user_id = auth.uid());

create policy scout_lists_insert_owner_scout_or_admin
on public.scout_lists
for insert
with check (
  owner_user_id = auth.uid()
  and public.current_user_role() in ('scout', 'admin')
);

create policy scout_lists_update_owner_or_admin
on public.scout_lists
for update
using (public.is_admin() or owner_user_id = auth.uid())
with check (public.is_admin() or owner_user_id = auth.uid());

create policy scout_lists_delete_owner_or_admin
on public.scout_lists
for delete
using (public.is_admin() or owner_user_id = auth.uid());

create policy scout_list_entries_select_owner_or_admin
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

create policy scout_list_entries_insert_owner_or_admin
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

create policy scout_list_entries_update_owner_or_admin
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

create policy scout_list_entries_delete_owner_or_admin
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

create policy scout_notes_select_owner_or_admin
on public.scout_notes
for select
using (public.is_admin() or scout_user_id = auth.uid());

create policy scout_notes_insert_owner_scout_or_admin
on public.scout_notes
for insert
with check (
  scout_user_id = auth.uid()
  and public.current_user_role() in ('scout', 'admin')
);

create policy scout_notes_update_owner_or_admin
on public.scout_notes
for update
using (public.is_admin() or scout_user_id = auth.uid())
with check (public.is_admin() or scout_user_id = auth.uid());

create policy scout_notes_delete_owner_or_admin
on public.scout_notes
for delete
using (public.is_admin() or scout_user_id = auth.uid());

create policy audit_logs_select_admin_only
on public.audit_logs
for select
using (public.is_admin());

create policy audit_logs_insert_actor_or_admin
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
