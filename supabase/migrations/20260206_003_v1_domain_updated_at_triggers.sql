begin;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute procedure public.set_updated_at();

drop trigger if exists trg_user_roles_updated_at on public.user_roles;
create trigger trg_user_roles_updated_at
before update on public.user_roles
for each row execute procedure public.set_updated_at();

drop trigger if exists trg_teams_updated_at on public.teams;
create trigger trg_teams_updated_at
before update on public.teams
for each row execute procedure public.set_updated_at();

drop trigger if exists trg_team_members_updated_at on public.team_members;
create trigger trg_team_members_updated_at
before update on public.team_members
for each row execute procedure public.set_updated_at();

drop trigger if exists trg_tournaments_updated_at on public.tournaments;
create trigger trg_tournaments_updated_at
before update on public.tournaments
for each row execute procedure public.set_updated_at();

drop trigger if exists trg_tournament_registrations_updated_at on public.tournament_registrations;
create trigger trg_tournament_registrations_updated_at
before update on public.tournament_registrations
for each row execute procedure public.set_updated_at();

drop trigger if exists trg_matches_updated_at on public.matches;
create trigger trg_matches_updated_at
before update on public.matches
for each row execute procedure public.set_updated_at();

drop trigger if exists trg_scout_lists_updated_at on public.scout_lists;
create trigger trg_scout_lists_updated_at
before update on public.scout_lists
for each row execute procedure public.set_updated_at();

drop trigger if exists trg_scout_list_entries_updated_at on public.scout_list_entries;
create trigger trg_scout_list_entries_updated_at
before update on public.scout_list_entries
for each row execute procedure public.set_updated_at();

drop trigger if exists trg_scout_notes_updated_at on public.scout_notes;
create trigger trg_scout_notes_updated_at
before update on public.scout_notes
for each row execute procedure public.set_updated_at();

commit;
