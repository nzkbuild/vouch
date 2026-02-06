-- Run after applying 20260206_001_v1_domain_schema_rls.sql
-- Purpose: quick smoke checks for schema, RLS, policies, and trigger wiring.

-- 1) Core tables exist
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in (
    'profiles',
    'user_roles',
    'teams',
    'team_members',
    'tournaments',
    'tournament_registrations',
    'matches',
    'scout_lists',
    'scout_list_entries',
    'scout_notes',
    'audit_logs'
  )
order by table_name;

-- 2) RLS enabled on all domain tables
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in (
    'profiles',
    'user_roles',
    'teams',
    'team_members',
    'tournaments',
    'tournament_registrations',
    'matches',
    'scout_lists',
    'scout_list_entries',
    'scout_notes',
    'audit_logs'
  )
order by tablename;

-- 3) Policy count per table (sanity)
select tablename, count(*) as policy_count
from pg_policies
where schemaname = 'public'
  and tablename in (
    'profiles',
    'user_roles',
    'teams',
    'team_members',
    'tournaments',
    'tournament_registrations',
    'matches',
    'scout_lists',
    'scout_list_entries',
    'scout_notes',
    'audit_logs'
  )
group by tablename
order by tablename;

-- 4) New-user trigger exists on auth.users
select trigger_name, event_manipulation, event_object_schema, event_object_table
from information_schema.triggers
where event_object_schema = 'auth'
  and event_object_table = 'users'
  and trigger_name = 'on_auth_user_created';

-- 5) Updated-at triggers exist on mutable public tables
select trigger_name, event_object_table
from information_schema.triggers
where event_object_schema = 'public'
  and trigger_name like 'trg\_%\_updated_at' escape '\'
order by event_object_table, trigger_name;

-- 6) Role helper functions are available
select routine_name
from information_schema.routines
where routine_schema = 'public'
  and routine_name in (
    'current_user_role',
    'is_admin',
    'is_team_manager',
    'can_manage_tournament',
    'handle_new_user'
  )
order by routine_name;
