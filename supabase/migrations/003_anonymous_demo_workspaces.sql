-- FactoryPulse anonymous guest sessions with isolated demo workspaces.
-- Apply after 002_auth_profiles_and_rls.sql.
-- Guests authenticate anonymously; they never receive access to the normalized
-- factory tables. Each guest can read/write only their own bounded JSON workspace.

create table if not exists public.demo_workspaces (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now(),
  constraint demo_workspaces_state_object check (
    jsonb_typeof(state) = 'object'
    and pg_column_size(state) <= 524288
  )
);

alter table public.demo_workspaces enable row level security;
revoke all on public.demo_workspaces from anon, authenticated;
grant select, insert, update on public.demo_workspaces to authenticated;

drop policy if exists "demo_workspace_select_owner" on public.demo_workspaces;
create policy "demo_workspace_select_owner"
  on public.demo_workspaces
  for select
  to authenticated
  using (
    auth.uid() = owner_id
    and auth.jwt() ->> 'is_anonymous' = 'true'
  );

drop policy if exists "demo_workspace_insert_owner" on public.demo_workspaces;
create policy "demo_workspace_insert_owner"
  on public.demo_workspaces
  for insert
  to authenticated
  with check (
    auth.uid() = owner_id
    and auth.jwt() ->> 'is_anonymous' = 'true'
  );

drop policy if exists "demo_workspace_update_owner" on public.demo_workspaces;
create policy "demo_workspace_update_owner"
  on public.demo_workspaces
  for update
  to authenticated
  using (
    auth.uid() = owner_id
    and auth.jwt() ->> 'is_anonymous' = 'true'
  )
  with check (
    auth.uid() = owner_id
    and auth.jwt() ->> 'is_anonymous' = 'true'
  );

-- Anonymous guests must not read or mutate the shared normalized factory
-- tables. They use demo_workspaces instead. Permanent users keep the existing
-- role-based RLS behavior.
drop policy if exists "machines_select_authenticated" on public.machines;
create policy "machines_select_authenticated"
  on public.machines for select to authenticated
  using (
    auth.jwt() ->> 'is_anonymous' is distinct from 'true'
    and public.current_user_role() in ('operator', 'technician', 'supervisor')
  );

drop policy if exists "machines_update_authenticated" on public.machines;
create policy "machines_update_authenticated"
  on public.machines for update to authenticated
  using (
    auth.jwt() ->> 'is_anonymous' is distinct from 'true'
    and public.current_user_role() in ('operator', 'technician', 'supervisor')
  )
  with check (
    auth.jwt() ->> 'is_anonymous' is distinct from 'true'
    and public.current_user_role() in ('operator', 'technician', 'supervisor')
  );

drop policy if exists "incidents_select_authenticated" on public.incidents;
create policy "incidents_select_authenticated"
  on public.incidents for select to authenticated
  using (
    auth.jwt() ->> 'is_anonymous' is distinct from 'true'
    and public.current_user_role() in ('operator', 'technician', 'supervisor')
  );

drop policy if exists "incidents_insert_operator" on public.incidents;
create policy "incidents_insert_operator"
  on public.incidents for insert to authenticated
  with check (
    auth.jwt() ->> 'is_anonymous' is distinct from 'true'
    and public.current_user_role() = 'operator'
  );

drop policy if exists "incidents_update_tech_or_supervisor" on public.incidents;
create policy "incidents_update_tech_or_supervisor"
  on public.incidents for update to authenticated
  using (
    auth.jwt() ->> 'is_anonymous' is distinct from 'true'
    and public.current_user_role() in ('technician', 'supervisor')
  )
  with check (
    auth.jwt() ->> 'is_anonymous' is distinct from 'true'
    and public.current_user_role() in ('technician', 'supervisor')
  );

drop policy if exists "tasks_select_authenticated" on public.maintenance_tasks;
create policy "tasks_select_authenticated"
  on public.maintenance_tasks for select to authenticated
  using (
    auth.jwt() ->> 'is_anonymous' is distinct from 'true'
    and public.current_user_role() in ('operator', 'technician', 'supervisor')
  );

drop policy if exists "tasks_insert_supervisor" on public.maintenance_tasks;
create policy "tasks_insert_supervisor"
  on public.maintenance_tasks for insert to authenticated
  with check (
    auth.jwt() ->> 'is_anonymous' is distinct from 'true'
    and public.current_user_role() = 'supervisor'
  );

drop policy if exists "tasks_update_tech_or_supervisor" on public.maintenance_tasks;
create policy "tasks_update_tech_or_supervisor"
  on public.maintenance_tasks for update to authenticated
  using (
    auth.jwt() ->> 'is_anonymous' is distinct from 'true'
    and public.current_user_role() in ('technician', 'supervisor')
  )
  with check (
    auth.jwt() ->> 'is_anonymous' is distinct from 'true'
    and public.current_user_role() in ('technician', 'supervisor')
  );

drop policy if exists "task_links_select_authenticated" on public.task_related_incidents;
create policy "task_links_select_authenticated"
  on public.task_related_incidents for select to authenticated
  using (
    auth.jwt() ->> 'is_anonymous' is distinct from 'true'
    and public.current_user_role() in ('operator', 'technician', 'supervisor')
  );

drop policy if exists "task_links_insert_supervisor" on public.task_related_incidents;
create policy "task_links_insert_supervisor"
  on public.task_related_incidents for insert to authenticated
  with check (
    auth.jwt() ->> 'is_anonymous' is distinct from 'true'
    and public.current_user_role() = 'supervisor'
  );

drop policy if exists "work_logs_select_authenticated" on public.work_logs;
create policy "work_logs_select_authenticated"
  on public.work_logs for select to authenticated
  using (
    auth.jwt() ->> 'is_anonymous' is distinct from 'true'
    and public.current_user_role() in ('operator', 'technician', 'supervisor')
  );

drop policy if exists "work_logs_insert_technician" on public.work_logs;
create policy "work_logs_insert_technician"
  on public.work_logs for insert to authenticated
  with check (
    auth.jwt() ->> 'is_anonymous' is distinct from 'true'
    and public.current_user_role() = 'technician'
  );

drop policy if exists "work_logs_update_technician" on public.work_logs;
create policy "work_logs_update_technician"
  on public.work_logs for update to authenticated
  using (
    auth.jwt() ->> 'is_anonymous' is distinct from 'true'
    and public.current_user_role() = 'technician'
  )
  with check (
    auth.jwt() ->> 'is_anonymous' is distinct from 'true'
    and public.current_user_role() = 'technician'
  );

drop policy if exists "verifications_select_authenticated" on public.verification_records;
create policy "verifications_select_authenticated"
  on public.verification_records for select to authenticated
  using (
    auth.jwt() ->> 'is_anonymous' is distinct from 'true'
    and public.current_user_role() in ('operator', 'technician', 'supervisor')
  );

drop policy if exists "verifications_insert_supervisor" on public.verification_records;
create policy "verifications_insert_supervisor"
  on public.verification_records for insert to authenticated
  with check (
    auth.jwt() ->> 'is_anonymous' is distinct from 'true'
    and public.current_user_role() = 'supervisor'
  );

drop policy if exists "verifications_update_supervisor" on public.verification_records;
create policy "verifications_update_supervisor"
  on public.verification_records for update to authenticated
  using (
    auth.jwt() ->> 'is_anonymous' is distinct from 'true'
    and public.current_user_role() = 'supervisor'
  )
  with check (
    auth.jwt() ->> 'is_anonymous' is distinct from 'true'
    and public.current_user_role() = 'supervisor'
  );

drop policy if exists "timeline_select_authenticated" on public.timeline_events;
create policy "timeline_select_authenticated"
  on public.timeline_events for select to authenticated
  using (
    auth.jwt() ->> 'is_anonymous' is distinct from 'true'
    and public.current_user_role() in ('operator', 'technician', 'supervisor')
  );

drop policy if exists "timeline_insert_own_role" on public.timeline_events;
create policy "timeline_insert_own_role"
  on public.timeline_events for insert to authenticated
  with check (
    auth.jwt() ->> 'is_anonymous' is distinct from 'true'
    and public.current_user_role() in ('operator', 'technician', 'supervisor')
    and lower(actor_role) = public.current_user_role()
  );

-- Store lightweight Gemini usage events. The table is only writable by the
-- SECURITY DEFINER rate-limit function; browser clients cannot inspect it.
create table if not exists public.gemini_extraction_requests (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists idx_gemini_extraction_requests_user_created
  on public.gemini_extraction_requests (user_id, created_at desc);

alter table public.gemini_extraction_requests enable row level security;
revoke all on public.gemini_extraction_requests from anon, authenticated;

create or replace function public.consume_gemini_extraction_limit()
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  caller_id uuid := auth.uid();
  short_window_count integer;
  daily_count integer;
begin
  if caller_id is null then
    return false;
  end if;

  perform pg_advisory_xact_lock(hashtextextended(caller_id::text, 0));

  delete from public.gemini_extraction_requests
  where created_at < now() - interval '1 day';

  select count(*) into short_window_count
  from public.gemini_extraction_requests
  where user_id = caller_id
    and created_at >= now() - interval '10 minutes';

  select count(*) into daily_count
  from public.gemini_extraction_requests
  where user_id = caller_id
    and created_at >= now() - interval '1 day';

  if short_window_count >= 5 or daily_count >= 20 then
    return false;
  end if;

  insert into public.gemini_extraction_requests (user_id)
  values (caller_id);

  return true;
end;
$$;

revoke all on function public.consume_gemini_extraction_limit() from public, anon;
grant execute on function public.consume_gemini_extraction_limit() to authenticated;
