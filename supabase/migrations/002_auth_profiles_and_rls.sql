-- FactoryPulse Milestone 3: Supabase Auth Profiles, Explicit Grants & Role-Based RLS
-- Apply this incremental migration on top of 001_initial_schema.sql.
-- Do NOT rerun 001_initial_schema.sql on an existing database.

-- 1. Profiles table linked to auth.users
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default '',
  badge_id text not null default '',
  role text not null default 'operator' check (role in ('operator', 'technician', 'supervisor')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role on public.profiles (role);

-- Auto-create profile row for new auth.users (always defaults to 'operator')
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    'operator'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Backfill profiles for any auth.users created before this migration
insert into public.profiles (id, email, full_name, role)
select
  u.id,
  u.email,
  coalesce(u.raw_user_meta_data ->> 'full_name', split_part(coalesce(u.email, ''), '@', 1)),
  'operator'
from auth.users u
on conflict (id) do nothing;

-- Helper function for RLS policies to read the signed-in user's assigned role
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- 2. Revoke unauthenticated anon access & set explicit authenticated grants
revoke all on schema public from anon;
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke all on all routines in schema public from anon;

grant usage on schema public to authenticated;

revoke all on function public.current_user_role() from public, anon;
grant execute on function public.current_user_role() to authenticated;

-- Users can read their own profile, but cannot insert, update, or delete roles
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;

-- Least-privilege table grants for authenticated users (further filtered by RLS)
revoke all on public.machines from anon, authenticated;
revoke all on public.incidents from anon, authenticated;
revoke all on public.maintenance_tasks from anon, authenticated;
revoke all on public.task_related_incidents from anon, authenticated;
revoke all on public.work_logs from anon, authenticated;
revoke all on public.verification_records from anon, authenticated;
revoke all on public.timeline_events from anon, authenticated;

grant select, update on public.machines to authenticated;
grant select, insert, update on public.incidents to authenticated;
grant select, insert, update on public.maintenance_tasks to authenticated;
grant select, insert on public.task_related_incidents to authenticated;
grant select, insert, update on public.work_logs to authenticated;
grant select, insert, update on public.verification_records to authenticated;
grant select, insert on public.timeline_events to authenticated;

-- 3. Drop permissive Milestone 2 demo policies
drop policy if exists "demo_read_machines" on public.machines;
drop policy if exists "demo_write_machines" on public.machines;

drop policy if exists "demo_read_incidents" on public.incidents;
drop policy if exists "demo_write_incidents" on public.incidents;

drop policy if exists "demo_read_tasks" on public.maintenance_tasks;
drop policy if exists "demo_write_tasks" on public.maintenance_tasks;

drop policy if exists "demo_read_task_links" on public.task_related_incidents;
drop policy if exists "demo_write_task_links" on public.task_related_incidents;

drop policy if exists "demo_read_work_logs" on public.work_logs;
drop policy if exists "demo_write_work_logs" on public.work_logs;

drop policy if exists "demo_read_verifications" on public.verification_records;
drop policy if exists "demo_write_verifications" on public.verification_records;

drop policy if exists "demo_read_timeline" on public.timeline_events;
drop policy if exists "demo_write_timeline" on public.timeline_events;

-- 4. Enable RLS & create role-specific policies
alter table public.profiles enable row level security;
alter table public.machines enable row level security;
alter table public.incidents enable row level security;
alter table public.maintenance_tasks enable row level security;
alter table public.task_related_incidents enable row level security;
alter table public.work_logs enable row level security;
alter table public.verification_records enable row level security;
alter table public.timeline_events enable row level security;

-- Profiles: authenticated users can read only their own profile (no client write policies)
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

-- Machines: all authenticated factory roles can read; authenticated roles can update status/readings during workflow
drop policy if exists "machines_select_authenticated" on public.machines;
create policy "machines_select_authenticated"
  on public.machines
  for select
  to authenticated
  using (public.current_user_role() in ('operator', 'technician', 'supervisor'));

drop policy if exists "machines_update_authenticated" on public.machines;
create policy "machines_update_authenticated"
  on public.machines
  for update
  to authenticated
  using (public.current_user_role() in ('operator', 'technician', 'supervisor'))
  with check (public.current_user_role() in ('operator', 'technician', 'supervisor'));

-- Incidents: all authenticated roles can read; operators can submit; technicians & supervisors can update status
drop policy if exists "incidents_select_authenticated" on public.incidents;
create policy "incidents_select_authenticated"
  on public.incidents
  for select
  to authenticated
  using (public.current_user_role() in ('operator', 'technician', 'supervisor'));

drop policy if exists "incidents_insert_operator" on public.incidents;
create policy "incidents_insert_operator"
  on public.incidents
  for insert
  to authenticated
  with check (public.current_user_role() = 'operator');

drop policy if exists "incidents_update_tech_or_supervisor" on public.incidents;
create policy "incidents_update_tech_or_supervisor"
  on public.incidents
  for update
  to authenticated
  using (public.current_user_role() in ('technician', 'supervisor'))
  with check (public.current_user_role() in ('technician', 'supervisor'));

-- Maintenance Tasks: all authenticated roles can read; supervisors create; technicians & supervisors update status
drop policy if exists "tasks_select_authenticated" on public.maintenance_tasks;
create policy "tasks_select_authenticated"
  on public.maintenance_tasks
  for select
  to authenticated
  using (public.current_user_role() in ('operator', 'technician', 'supervisor'));

drop policy if exists "tasks_insert_supervisor" on public.maintenance_tasks;
create policy "tasks_insert_supervisor"
  on public.maintenance_tasks
  for insert
  to authenticated
  with check (public.current_user_role() = 'supervisor');

drop policy if exists "tasks_update_tech_or_supervisor" on public.maintenance_tasks;
create policy "tasks_update_tech_or_supervisor"
  on public.maintenance_tasks
  for update
  to authenticated
  using (public.current_user_role() in ('technician', 'supervisor'))
  with check (public.current_user_role() in ('technician', 'supervisor'));

-- Related Incident Links: all authenticated roles can read; supervisors can link related incidents
drop policy if exists "task_links_select_authenticated" on public.task_related_incidents;
create policy "task_links_select_authenticated"
  on public.task_related_incidents
  for select
  to authenticated
  using (public.current_user_role() in ('operator', 'technician', 'supervisor'));

drop policy if exists "task_links_insert_supervisor" on public.task_related_incidents;
create policy "task_links_insert_supervisor"
  on public.task_related_incidents
  for insert
  to authenticated
  with check (public.current_user_role() = 'supervisor');

-- Work Logs: all authenticated roles can read; technicians can insert & update work logs
drop policy if exists "work_logs_select_authenticated" on public.work_logs;
create policy "work_logs_select_authenticated"
  on public.work_logs
  for select
  to authenticated
  using (public.current_user_role() in ('operator', 'technician', 'supervisor'));

drop policy if exists "work_logs_insert_technician" on public.work_logs;
create policy "work_logs_insert_technician"
  on public.work_logs
  for insert
  to authenticated
  with check (public.current_user_role() = 'technician');

drop policy if exists "work_logs_update_technician" on public.work_logs;
create policy "work_logs_update_technician"
  on public.work_logs
  for update
  to authenticated
  using (public.current_user_role() = 'technician')
  with check (public.current_user_role() = 'technician');

-- Verification Records: all authenticated roles can read; supervisors can insert & update verifications
drop policy if exists "verifications_select_authenticated" on public.verification_records;
create policy "verifications_select_authenticated"
  on public.verification_records
  for select
  to authenticated
  using (public.current_user_role() in ('operator', 'technician', 'supervisor'));

drop policy if exists "verifications_insert_supervisor" on public.verification_records;
create policy "verifications_insert_supervisor"
  on public.verification_records
  for insert
  to authenticated
  with check (public.current_user_role() = 'supervisor');

drop policy if exists "verifications_update_supervisor" on public.verification_records;
create policy "verifications_update_supervisor"
  on public.verification_records
  for update
  to authenticated
  using (public.current_user_role() = 'supervisor')
  with check (public.current_user_role() = 'supervisor');

-- Timeline Events: all authenticated roles can read; authenticated roles can insert events matching their own role
drop policy if exists "timeline_select_authenticated" on public.timeline_events;
create policy "timeline_select_authenticated"
  on public.timeline_events
  for select
  to authenticated
  using (public.current_user_role() in ('operator', 'technician', 'supervisor'));

drop policy if exists "timeline_insert_own_role" on public.timeline_events;
create policy "timeline_insert_own_role"
  on public.timeline_events
  for insert
  to authenticated
  with check (
    public.current_user_role() in ('operator', 'technician', 'supervisor')
    and lower(actor_role) = public.current_user_role()
  );
