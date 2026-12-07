-- FactoryPulse Milestone 2: Supabase Schema, Indexes, RLS Policies & Demo Seed
-- Run this script in the Supabase SQL Editor or via Supabase CLI migrations.

-- 1. Machines
create table if not exists public.machines (
  id text primary key,
  name text not null,
  model text not null,
  bay text not null,
  line text not null,
  criticality text not null check (criticality in ('Standard', 'High', 'Bottleneck')),
  status text not null check (status in ('Operational', 'Attention Needed', 'Under Maintenance')),
  baseline_vibration_mm_s numeric(6,2) not null,
  vibration_mm_s numeric(6,2) not null,
  temperature_c numeric(6,2) not null,
  spindle_load_pct integer not null,
  readings_updated_label text not null,
  created_at timestamptz not null default now()
);

-- 2. Shift Incidents (preserves original_report_text alongside structured/edited fields)
create table if not exists public.incidents (
  id text primary key,
  machine_id text not null references public.machines(id) on delete cascade,
  title text not null,
  description text not null,
  original_report_text text not null,
  category text not null check (category in ('Vibration', 'Thermal', 'Alignment', 'Leak', 'Noise', 'Electrical')),
  severity text not null check (severity in ('Low', 'Medium', 'High', 'Critical')),
  shift text not null,
  reported_by text not null,
  reported_at timestamptz not null default now(),
  simulated_spot_reading text,
  status text not null check (status in ('Open', 'Task Assigned', 'In Repair', 'Pending Verification', 'Verified & Closed')),
  mock_suggestion jsonb
);

-- 3. Maintenance Tasks
create table if not exists public.maintenance_tasks (
  id text primary key,
  incident_id text not null references public.incidents(id) on delete cascade,
  machine_id text not null references public.machines(id) on delete cascade,
  title text not null,
  instructions text not null,
  priority_level text not null check (priority_level in ('Low', 'Medium', 'High', 'Critical')),
  assigned_to text not null,
  created_by text not null,
  created_at timestamptz not null default now(),
  status text not null check (status in ('Open', 'In Progress', 'Pending Verification', 'Verified & Closed')),
  ai_assisted_match_accepted boolean not null default false
);

-- 4. Related-Incident Links (many-to-many between maintenance tasks and historical incidents)
create table if not exists public.task_related_incidents (
  task_id text not null references public.maintenance_tasks(id) on delete cascade,
  related_incident_id text not null references public.incidents(id) on delete cascade,
  linked_at timestamptz not null default now(),
  primary key (task_id, related_incident_id)
);

-- 5. Technician Work Logs
create table if not exists public.work_logs (
  id uuid primary key default gen_random_uuid(),
  task_id text not null unique references public.maintenance_tasks(id) on delete cascade,
  machine_id text not null references public.machines(id) on delete cascade,
  technician_name text not null,
  shift text not null,
  logged_at timestamptz not null default now(),
  inspection_findings text not null,
  root_cause text not null,
  repair_actions text not null,
  post_repair_simulated_check text not null
);

-- 6. Supervisor Verification Records
create table if not exists public.verification_records (
  id uuid primary key default gen_random_uuid(),
  task_id text not null unique references public.maintenance_tasks(id) on delete cascade,
  machine_id text not null references public.machines(id) on delete cascade,
  supervisor_name text not null,
  verified_at timestamptz not null default now(),
  checklist_confirmed boolean not null default true,
  verification_notes text not null
);

-- 7. Chronological Timeline Events
create table if not exists public.timeline_events (
  id text primary key,
  machine_id text not null references public.machines(id) on delete cascade,
  incident_id text references public.incidents(id) on delete set null,
  task_id text references public.maintenance_tasks(id) on delete set null,
  event_type text not null check (event_type in ('Incident Reported', 'Task Created', 'Repair Logged', 'Verified & Closed')),
  occurred_at timestamptz not null default now(),
  shift text not null,
  actor_name text not null,
  actor_role text not null check (actor_role in ('Operator', 'Technician', 'Supervisor')),
  title text not null,
  details text not null,
  badge_text text
);

-- Indexes for common queries & foreign keys
create index if not exists idx_incidents_machine_reported
  on public.incidents (machine_id, reported_at desc);

create index if not exists idx_incidents_status
  on public.incidents (status);

create index if not exists idx_tasks_machine_created
  on public.maintenance_tasks (machine_id, created_at desc);

create index if not exists idx_tasks_incident
  on public.maintenance_tasks (incident_id);

create index if not exists idx_tasks_status
  on public.maintenance_tasks (status);

create index if not exists idx_task_related_incident
  on public.task_related_incidents (related_incident_id);

create index if not exists idx_work_logs_machine
  on public.work_logs (machine_id, logged_at desc);

create index if not exists idx_verification_records_machine
  on public.verification_records (machine_id, verified_at desc);

create index if not exists idx_timeline_machine_occurred
  on public.timeline_events (machine_id, occurred_at asc);

-- Row Level Security (RLS)
-- NOTE: Milestone 2 uses a non-authenticated Demo Role Switcher.
-- These prototype RLS policies allow read/write access via the publishable anon key
-- for demo continuity. Replace with authenticated auth.uid() / role policies before production.

alter table public.machines enable row level security;
alter table public.incidents enable row level security;
alter table public.maintenance_tasks enable row level security;
alter table public.task_related_incidents enable row level security;
alter table public.work_logs enable row level security;
alter table public.verification_records enable row level security;
alter table public.timeline_events enable row level security;

drop policy if exists "demo_read_machines" on public.machines;
drop policy if exists "demo_write_machines" on public.machines;
create policy "demo_read_machines" on public.machines for select to anon, authenticated using (true);
create policy "demo_write_machines" on public.machines for all to anon, authenticated using (true) with check (true);

drop policy if exists "demo_read_incidents" on public.incidents;
drop policy if exists "demo_write_incidents" on public.incidents;
create policy "demo_read_incidents" on public.incidents for select to anon, authenticated using (true);
create policy "demo_write_incidents" on public.incidents for all to anon, authenticated using (true) with check (true);

drop policy if exists "demo_read_tasks" on public.maintenance_tasks;
drop policy if exists "demo_write_tasks" on public.maintenance_tasks;
create policy "demo_read_tasks" on public.maintenance_tasks for select to anon, authenticated using (true);
create policy "demo_write_tasks" on public.maintenance_tasks for all to anon, authenticated using (true) with check (true);

drop policy if exists "demo_read_task_links" on public.task_related_incidents;
drop policy if exists "demo_write_task_links" on public.task_related_incidents;
create policy "demo_read_task_links" on public.task_related_incidents for select to anon, authenticated using (true);
create policy "demo_write_task_links" on public.task_related_incidents for all to anon, authenticated using (true) with check (true);

drop policy if exists "demo_read_work_logs" on public.work_logs;
drop policy if exists "demo_write_work_logs" on public.work_logs;
create policy "demo_read_work_logs" on public.work_logs for select to anon, authenticated using (true);
create policy "demo_write_work_logs" on public.work_logs for all to anon, authenticated using (true) with check (true);

drop policy if exists "demo_read_verifications" on public.verification_records;
drop policy if exists "demo_write_verifications" on public.verification_records;
create policy "demo_read_verifications" on public.verification_records for select to anon, authenticated using (true);
create policy "demo_write_verifications" on public.verification_records for all to anon, authenticated using (true) with check (true);

drop policy if exists "demo_read_timeline" on public.timeline_events;
drop policy if exists "demo_write_timeline" on public.timeline_events;
create policy "demo_read_timeline" on public.timeline_events for select to anon, authenticated using (true);
create policy "demo_write_timeline" on public.timeline_events for all to anon, authenticated using (true) with check (true);

-- Idempotent Demo Seed Data (mirrors simulated baseline)
insert into public.machines (
  id, name, model, bay, line, criticality, status,
  baseline_vibration_mm_s, vibration_mm_s, temperature_c, spindle_load_pct, readings_updated_label
) values
  ('CNC-04', 'CNC-04 · Vertical Machining Center', 'Haas VF-4SS (Simulated Asset)', 'Bay 2', 'Spindle Line A', 'Bottleneck', 'Operational', 1.9, 2.1, 43, 64, 'Simulated · 5m ago'),
  ('PRESS-01', 'PRESS-01 · 250T Hydraulic Press', 'Schuler H-250 (Simulated Asset)', 'Bay 1', 'Stamping Line', 'High', 'Attention Needed', 2.4, 2.6, 56, 78, 'Simulated · 12m ago'),
  ('CNC-02', 'CNC-02 · Precision Turning Center', 'Mazak QT-250 (Simulated Asset)', 'Bay 2', 'Spindle Line A', 'Standard', 'Operational', 1.5, 1.4, 39, 52, 'Simulated · 8m ago'),
  ('ROBOT-03', 'ROBOT-03 · 6-Axis Weld Cell', 'Fanuc ArcMate 120iC (Simulated Asset)', 'Bay 3', 'Subframe Assembly', 'High', 'Operational', 1.1, 1.2, 37, 48, 'Simulated · 15m ago'),
  ('CONV-02', 'CONV-02 · Final Inspection Conveyor', 'Dorner 3200 Series (Simulated Asset)', 'Bay 4', 'Pack & QA', 'Standard', 'Operational', 1.3, 1.3, 31, 41, 'Simulated · 4m ago')
on conflict (id) do nothing;

insert into public.incidents (
  id, machine_id, title, description, original_report_text, category, severity, shift, reported_by, reported_at, simulated_spot_reading, status, mock_suggestion
) values
  (
    'INC-2041', 'CNC-04',
    'High-frequency spindle chatter during 4140 steel roughing',
    'Operator noted rhythmic vibration and audible chatter when ramping spindle above 7,500 RPM on pocket roughing pass. Surface finish showed faint chatter marks.',
    'High-frequency spindle chatter during 4140 steel roughing — Operator noted rhythmic vibration and audible chatter when ramping spindle above 7,500 RPM on pocket roughing pass. Surface finish showed faint chatter marks.',
    'Vibration', 'Medium', 'Shift B (14:00–22:00)', 'Devon Brooks (Operator)', '2026-11-28T18:40:00Z', '4.6 mm/s RMS (Simulated)', 'Verified & Closed', null
  ),
  (
    'INC-2068', 'CNC-04',
    'Intermittent table & spindle vibration at 8,500 RPM',
    'Night shift reported renewed vibration spikes during finishing cuts on housing bracket batch. Vibration subsided after feed override reduced to 80%, flagged for follow-up across shifts.',
    'Intermittent table & spindle vibration at 8,500 RPM — Night shift reported renewed vibration spikes during finishing cuts on housing bracket batch. Vibration subsided after feed override reduced to 80%, flagged for follow-up across shifts.',
    'Vibration', 'High', 'Shift C (22:00–06:00)', 'Elena Ortiz (Operator)', '2026-12-04T03:15:00Z', '5.4 mm/s RMS (Simulated)', 'Verified & Closed', null
  ),
  (
    'INC-2089', 'PRESS-01',
    'Minor hydraulic manifold weep & elevated oil temp',
    'Slow hydraulic fluid weeping observed near proportional valve block B during continuous stamping run. Drip tray placed; pressure remains within tolerance.',
    'Minor hydraulic manifold weep & elevated oil temp — Slow hydraulic fluid weeping observed near proportional valve block B during continuous stamping run. Drip tray placed; pressure remains within tolerance.',
    'Leak', 'Medium', 'Shift C (22:00–06:00)', 'Samir Patel (Operator)', '2026-12-07T04:50:00Z', '56 °C oil temp (Simulated)', 'Task Assigned',
    '{"generatedAt":"2026-12-07 04:51","disclaimer":"Mock AI Suggestion — Requires Human Review before creating or modifying work orders.","summarySuggestion":"Valve block B O-ring wear pattern matches prior thermal expansion weep checks on PRESS-01.","suggestedChecklist":["Inspect valve block B mounting torque and flange O-rings","Check hydraulic oil cooler fins for dust buildup","Verify manifold pressure stability for 10 cycles after reseal"],"relatedIncidents":[],"reviewedBySupervisor":true}'::jsonb
  ),
  (
    'INC-2074', 'ROBOT-03',
    'Wire feeder tension hesitation on weld seam #4',
    'Brief wire feed slip triggered arc-fault warning twice during shift changeover. Liner blown clean and spool re-seated.',
    'Wire feeder tension hesitation on weld seam #4 — Brief wire feed slip triggered arc-fault warning twice during shift changeover. Liner blown clean and spool re-seated.',
    'Alignment', 'Low', 'Shift A (06:00–14:00)', 'Maya Lin (Operator)', '2026-12-05T11:20:00Z', 'Feed current 3.1 A (Simulated)', 'Verified & Closed', null
  )
on conflict (id) do nothing;

insert into public.maintenance_tasks (
  id, incident_id, machine_id, title, instructions, priority_level, assigned_to, created_by, created_at, status, ai_assisted_match_accepted
) values
  ('TSK-291', 'INC-2041', 'CNC-04', 'Inspect CNC-04 toolholder balance & drawbar clamp force', 'Check spindle taper runout, test drawbar pull force, and inspect roughing toolholder T-12 for imbalance.', 'Medium', 'Carlos Vega (Technician)', 'Priya Nair (Supervisor)', '2026-11-28T19:15:00Z', 'Verified & Closed', false),
  ('TSK-298', 'INC-2068', 'CNC-04', 'Check Y-axis gibs & spindle bearing preload on CNC-04', 'Inspect Y-axis way gib tension and check spindle bearing noise/vibration across 4,000–10,000 RPM sweep.', 'High', 'Carlos Vega (Technician)', 'Priya Nair (Supervisor)', '2026-12-04T06:30:00Z', 'Verified & Closed', true),
  ('TSK-302', 'INC-2089', 'PRESS-01', 'Inspect PRESS-01 valve block B seals & oil cooler', 'Inspect proportional valve block B O-rings for weeping and clear cooler airflow path.', 'Medium', 'Carlos Vega (Technician)', 'Priya Nair (Supervisor)', '2026-12-07T06:20:00Z', 'Open', true),
  ('TSK-299', 'INC-2074', 'ROBOT-03', 'Inspect ROBOT-03 wire feeder drive rolls & liner', 'Replace worn drive roll groove if scored and verify feed tension gauge.', 'Low', 'Carlos Vega (Technician)', 'Priya Nair (Supervisor)', '2026-12-05T11:45:00Z', 'Verified & Closed', false)
on conflict (id) do nothing;

insert into public.task_related_incidents (task_id, related_incident_id)
values ('TSK-298', 'INC-2041')
on conflict do nothing;

insert into public.work_logs (
  task_id, machine_id, technician_name, shift, logged_at, inspection_findings, root_cause, repair_actions, post_repair_simulated_check
) values
  ('TSK-291', 'CNC-04', 'Carlos Vega (Technician)', 'Shift B (14:00–22:00)', '2026-11-28T20:45:00Z', 'Toolholder T-12 collet nut showed uneven wear and slight chip packing in taper.', 'Contaminated taper & worn collet assembly on T-12.', 'Cleaned CAT-40 spindle taper, replaced collet nut on T-12, verified drawbar force at spec.', '1.9 mm/s RMS at 8,000 RPM (Simulated)'),
  ('TSK-298', 'CNC-04', 'Carlos Vega (Technician)', 'Shift A (06:00–14:00)', '2026-12-04T09:10:00Z', 'Found Y-axis gib lock screw slightly backed out; minor resonance around 8,500 RPM under load.', 'Loosened Y-axis gib lock screw; early wear suspected on spindle front bearing spacer if vibration recurs.', 'Adjusted and torqued Y-axis gib lock screw with threadlocker. Logged watch note for next 5 shifts.', '2.1 mm/s RMS at 8,500 RPM (Simulated)'),
  ('TSK-299', 'ROBOT-03', 'Carlos Vega (Technician)', 'Shift A (06:00–14:00)', '2026-12-05T12:30:00Z', 'Drive roll tension slightly below target; spatter buildup in torch liner.', 'Spatter accumulation in wire liner.', 'Replaced liner tip, reset drive roll tension.', 'Smooth feed across 12 test welds (Simulated)')
on conflict (task_id) do nothing;

insert into public.verification_records (
  task_id, machine_id, supervisor_name, verified_at, checklist_confirmed, verification_notes
) values
  ('TSK-291', 'CNC-04', 'Priya Nair (Supervisor)', '2026-11-28T21:20:00Z', true, 'Test cut verified clean finish; cleared CNC-04 for Shift C handoff.'),
  ('TSK-298', 'CNC-04', 'Priya Nair (Supervisor)', '2026-12-04T10:05:00Z', true, 'Verified vibration dropped back near 1.9 mm/s baseline. Keep watch note active in shift handoff.'),
  ('TSK-299', 'ROBOT-03', 'Priya Nair (Supervisor)', '2026-12-05T13:05:00Z', true, 'Verified arc stability on weld coupon.')
on conflict (task_id) do nothing;

insert into public.timeline_events (
  id, machine_id, incident_id, task_id, event_type, occurred_at, shift, actor_name, actor_role, title, details, badge_text
) values
  ('EVT-101', 'CNC-04', 'INC-2041', null, 'Incident Reported', '2026-11-28T18:40:00Z', 'Shift B (14:00–22:00)', 'Devon Brooks', 'Operator', 'INC-2041 · High-frequency spindle chatter during 4140 steel roughing', 'Audible chatter above 7,500 RPM. Simulated spot reading: 4.6 mm/s RMS.', 'Medium · Vibration'),
  ('EVT-102', 'CNC-04', 'INC-2041', 'TSK-291', 'Task Created', '2026-11-28T19:15:00Z', 'Shift B (14:00–22:00)', 'Priya Nair', 'Supervisor', 'TSK-291 · Inspect CNC-04 toolholder balance & drawbar clamp force', 'Assigned to Carlos Vega for spindle taper & toolholder inspection.', 'Task Created'),
  ('EVT-103', 'CNC-04', 'INC-2041', 'TSK-291', 'Repair Logged', '2026-11-28T20:45:00Z', 'Shift B (14:00–22:00)', 'Carlos Vega', 'Technician', 'TSK-291 · Cleaned CAT-40 taper & replaced worn T-12 collet nut', 'Root cause: Contaminated taper & worn collet. Post-repair check: 1.9 mm/s RMS (Simulated).', 'Repair Logged'),
  ('EVT-104', 'CNC-04', 'INC-2041', 'TSK-291', 'Verified & Closed', '2026-11-28T21:20:00Z', 'Shift B (14:00–22:00)', 'Priya Nair', 'Supervisor', 'TSK-291 · Verified & Closed by Supervisor', 'Test cut verified clean finish; cleared CNC-04 for Shift C handoff.', 'Verified & Closed'),
  ('EVT-105', 'CNC-04', 'INC-2068', null, 'Incident Reported', '2026-12-04T03:15:00Z', 'Shift C (22:00–06:00)', 'Elena Ortiz', 'Operator', 'INC-2068 · Intermittent table & spindle vibration at 8,500 RPM', 'Renewed vibration spikes on housing bracket batch. Simulated spot reading: 5.4 mm/s RMS.', 'High · Vibration'),
  ('EVT-106', 'CNC-04', 'INC-2068', 'TSK-298', 'Task Created', '2026-12-04T06:30:00Z', 'Shift A (06:00–14:00)', 'Priya Nair', 'Supervisor', 'TSK-298 · Check Y-axis gibs & spindle bearing preload on CNC-04', 'Supervisor linked prior vibration history INC-2041 and dispatched morning check.', 'Linked History'),
  ('EVT-107', 'CNC-04', 'INC-2068', 'TSK-298', 'Repair Logged', '2026-12-04T09:10:00Z', 'Shift A (06:00–14:00)', 'Carlos Vega', 'Technician', 'TSK-298 · Torqued Y-axis gib lock screw & flagged bearing watch', 'Post-repair check: 2.1 mm/s RMS (Simulated). Flagged watch note if vibration recurs within 5 shifts.', 'Repair Logged'),
  ('EVT-108', 'CNC-04', 'INC-2068', 'TSK-298', 'Verified & Closed', '2026-12-04T10:05:00Z', 'Shift A (06:00–14:00)', 'Priya Nair', 'Supervisor', 'TSK-298 · Verified & Closed by Supervisor', 'Vibration returned near baseline; watch note preserved across shifts.', 'Verified & Closed'),
  ('EVT-109', 'ROBOT-03', 'INC-2074', null, 'Incident Reported', '2026-12-05T11:20:00Z', 'Shift A (06:00–14:00)', 'Maya Lin', 'Operator', 'INC-2074 · Wire feeder tension hesitation on weld seam #4', 'Brief arc-fault warning during shift changeover.', 'Low · Alignment'),
  ('EVT-110', 'ROBOT-03', 'INC-2074', 'TSK-299', 'Verified & Closed', '2026-12-05T13:05:00Z', 'Shift A (06:00–14:00)', 'Priya Nair', 'Supervisor', 'TSK-299 · Liner replaced & arc stability verified', 'Technician replaced liner tip; supervisor verified weld coupon.', 'Verified & Closed'),
  ('EVT-111', 'PRESS-01', 'INC-2089', null, 'Incident Reported', '2026-12-07T04:50:00Z', 'Shift C (22:00–06:00)', 'Samir Patel', 'Operator', 'INC-2089 · Minor hydraulic manifold weep & elevated oil temp', 'Slow fluid weeping near valve block B. Simulated temp: 56 °C.', 'Medium · Leak'),
  ('EVT-112', 'PRESS-01', 'INC-2089', 'TSK-302', 'Task Created', '2026-12-07T06:20:00Z', 'Shift A (06:00–14:00)', 'Priya Nair', 'Supervisor', 'TSK-302 · Inspect PRESS-01 valve block B seals & oil cooler', 'Queued for morning maintenance technician.', 'Task Created')
on conflict (id) do nothing;
