-- Authorization behavior smoke tests for V1 RLS policies.
-- Runs entirely inside a transaction and rolls back all inserted test data.

begin;

create function pg_temp.assert_true(condition boolean, message text)
returns void
language plpgsql
as $$
begin
  if not condition then
    raise exception 'assertion_failed: %', message;
  end if;
end;
$$;

-- Deterministic IDs for this test run (transaction-scoped).
select set_config('app.rls.u_owner', gen_random_uuid()::text, true);
select set_config('app.rls.u_other', gen_random_uuid()::text, true);
select set_config('app.rls.u_org', gen_random_uuid()::text, true);
select set_config('app.rls.u_scout', gen_random_uuid()::text, true);
select set_config('app.rls.team_id', gen_random_uuid()::text, true);
select set_config('app.rls.tournament_id', gen_random_uuid()::text, true);
select set_config('app.rls.scout_list_id', gen_random_uuid()::text, true);

-- Seed auth users.
insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values (
  current_setting('app.rls.u_owner')::uuid,
  'authenticated',
  'authenticated',
  concat('rls-owner-', current_setting('app.rls.u_owner'), '@example.test'),
  'x',
  now(),
  '{}'::jsonb,
  '{}'::jsonb,
  now(),
  now()
);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values (
  current_setting('app.rls.u_other')::uuid,
  'authenticated',
  'authenticated',
  concat('rls-other-', current_setting('app.rls.u_other'), '@example.test'),
  'x',
  now(),
  '{}'::jsonb,
  '{}'::jsonb,
  now(),
  now()
);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values (
  current_setting('app.rls.u_org')::uuid,
  'authenticated',
  'authenticated',
  concat('rls-org-', current_setting('app.rls.u_org'), '@example.test'),
  'x',
  now(),
  '{}'::jsonb,
  '{}'::jsonb,
  now(),
  now()
);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values (
  current_setting('app.rls.u_scout')::uuid,
  'authenticated',
  'authenticated',
  concat('rls-scout-', current_setting('app.rls.u_scout'), '@example.test'),
  'x',
  now(),
  '{}'::jsonb,
  '{}'::jsonb,
  now(),
  now()
);

-- Assign elevated app roles where needed.
update public.user_roles
set role = 'organizer'
where user_id = current_setting('app.rls.u_org')::uuid;

update public.user_roles
set role = 'scout'
where user_id = current_setting('app.rls.u_scout')::uuid;

set local role authenticated;
set local row_security = on;
select set_config('request.jwt.claim.role', 'authenticated', true);

-- 1) Team owner can create own team.
select set_config('request.jwt.claim.sub', current_setting('app.rls.u_owner'), true);

insert into public.teams (id, owner_user_id, name, slug, description, region)
values (
  current_setting('app.rls.team_id')::uuid,
  current_setting('app.rls.u_owner')::uuid,
  'RLS Owner Team',
  concat('rls-owner-team-', left(current_setting('app.rls.u_owner'), 8)),
  'Owned by owner',
  'MY'
);

select pg_temp.assert_true(
  exists (select 1 from public.teams where id = current_setting('app.rls.team_id')::uuid),
  'owner should be able to create team'
);

-- 2) Other user cannot update or delete owner team.
select set_config('request.jwt.claim.sub', current_setting('app.rls.u_other'), true);

update public.teams
set description = 'tampered-by-other'
where id = current_setting('app.rls.team_id')::uuid;

delete from public.teams
where id = current_setting('app.rls.team_id')::uuid;

select pg_temp.assert_true(
  exists (
    select 1
    from public.teams
    where id = current_setting('app.rls.team_id')::uuid
      and description = 'Owned by owner'
  ),
  'cross-tenant team update/delete should be blocked'
);

-- 3) Organizer can create tournament.
select set_config('request.jwt.claim.sub', current_setting('app.rls.u_org'), true);

insert into public.tournaments (
  id,
  organizer_id,
  organizer_user_id,
  name,
  title,
  slug,
  start_at,
  location_lat,
  location_lng,
  location_address,
  visibility_radius_km,
  format,
  slots_total,
  contact_info,
  approval_mode
)
values (
  current_setting('app.rls.tournament_id')::uuid,
  current_setting('app.rls.u_org')::uuid,
  current_setting('app.rls.u_org')::uuid,
  'RLS Tournament',
  'RLS Tournament',
  concat('rls-tournament-', left(current_setting('app.rls.u_org'), 8)),
  now() + interval '7 days',
  3.1390,
  101.6869,
  'Kuala Lumpur',
  25,
  'single_elimination',
  16,
  'ops@vouchplay.app',
  'manual'
);

select pg_temp.assert_true(
  exists (select 1 from public.tournaments where id = current_setting('app.rls.tournament_id')::uuid),
  'organizer should be able to create tournament'
);

-- 4) Other user cannot modify organizer tournament.
select set_config('request.jwt.claim.sub', current_setting('app.rls.u_other'), true);

update public.tournaments
set title = 'tampered-title'
where id = current_setting('app.rls.tournament_id')::uuid;

-- Switch back to owner to verify tournament row was not modified.
select set_config('request.jwt.claim.sub', current_setting('app.rls.u_org'), true);

select pg_temp.assert_true(
  exists (
    select 1
    from public.tournaments
    where id = current_setting('app.rls.tournament_id')::uuid
      and title = 'RLS Tournament'
  ),
  'cross-tenant tournament update should be blocked'
);

-- 5) Scout can create private scout list.
select set_config('request.jwt.claim.sub', current_setting('app.rls.u_scout'), true);

insert into public.scout_lists (id, owner_user_id, name, description)
values (
  current_setting('app.rls.scout_list_id')::uuid,
  current_setting('app.rls.u_scout')::uuid,
  concat('RLS Scout List ', left(current_setting('app.rls.u_scout'), 8)),
  'private scout list'
);

select pg_temp.assert_true(
  exists (select 1 from public.scout_lists where id = current_setting('app.rls.scout_list_id')::uuid),
  'scout should be able to create own scout list'
);

-- 6) Non-owner cannot read scout list.
select set_config('request.jwt.claim.sub', current_setting('app.rls.u_other'), true);

select pg_temp.assert_true(
  (select count(*) from public.scout_lists where id = current_setting('app.rls.scout_list_id')::uuid) = 0,
  'non-owner should not be able to read scout list'
);

rollback;
