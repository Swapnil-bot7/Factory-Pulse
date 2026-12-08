import { SupabaseClient } from "@supabase/supabase-js";
import {
  IncidentCategory,
  IncidentSeverity,
  IncidentStatus,
  Machine,
  MachineStatus,
  MaintenanceTask,
  MockAISuggestion,
  ShiftIncident,
  ShiftName,
  TaskStatus,
  TimelineEvent,
  TimelineEventType,
  UserRole,
} from "@/types/factory";

interface MachineRow {
  id: string;
  name: string;
  model: string;
  bay: string;
  line: string;
  criticality: Machine["criticality"];
  status: MachineStatus;
  baseline_vibration_mm_s: number;
  vibration_mm_s: number;
  temperature_c: number;
  spindle_load_pct: number;
  readings_updated_label: string;
}

interface IncidentRow {
  id: string;
  machine_id: string;
  title: string;
  description: string;
  original_report_text: string;
  category: IncidentCategory;
  severity: IncidentSeverity;
  shift: ShiftName;
  reported_by: string;
  reported_at: string;
  simulated_spot_reading: string | null;
  status: IncidentStatus;
  mock_suggestion: MockAISuggestion | null;
}

interface MaintenanceTaskRow {
  id: string;
  incident_id: string;
  machine_id: string;
  title: string;
  instructions: string;
  priority_level: IncidentSeverity;
  assigned_to: string;
  created_by: string;
  created_at: string;
  status: TaskStatus;
  ai_assisted_match_accepted: boolean;
}

interface TaskRelatedIncidentRow {
  task_id: string;
  related_incident_id: string;
}

interface WorkLogRow {
  task_id: string;
  machine_id: string;
  technician_name: string;
  shift: ShiftName;
  logged_at: string;
  inspection_findings: string;
  root_cause: string;
  repair_actions: string;
  post_repair_simulated_check: string;
}

interface VerificationRecordRow {
  task_id: string;
  machine_id: string;
  supervisor_name: string;
  verified_at: string;
  checklist_confirmed: boolean;
  verification_notes: string;
}

interface TimelineEventRow {
  id: string;
  machine_id: string;
  incident_id: string | null;
  task_id: string | null;
  event_type: TimelineEventType;
  occurred_at: string;
  shift: ShiftName;
  actor_name: string;
  actor_role: UserRole;
  title: string;
  details: string;
  badge_text: string | null;
}

export type DbRole = "operator" | "technician" | "supervisor";

export interface UserProfileRecord {
  id: string;
  email: string;
  fullName: string;
  badgeId: string;
  role: UserRole;
}

function mapDbRoleToUserRole(dbRole: DbRole): UserRole {
  if (dbRole === "technician") return "Technician";
  if (dbRole === "supervisor") return "Supervisor";
  return "Operator";
}

export async function fetchUserProfile(
  client: SupabaseClient,
  userId: string
): Promise<UserProfileRecord | null> {
  const { data, error } = await client
    .from("profiles")
    .select("id, email, full_name, badge_id, role")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }
  if (!data) return null;

  return {
    id: data.id as string,
    email: (data.email as string) || "",
    fullName: (data.full_name as string) || (data.email as string) || "User",
    badgeId: (data.badge_id as string) || "",
    role: mapDbRoleToUserRole(data.role as DbRole),
  };
}

export function formatIsoForDisplay(isoValue: string): string {
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) return isoValue;
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const hh = String(date.getHours()).padStart(2, "0");
  const min = String(date.getMinutes()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

export interface HydratedFactoryPulseState {
  machines: Machine[];
  incidents: ShiftIncident[];
  tasks: MaintenanceTask[];
  timelineEvents: TimelineEvent[];
}

export async function fetchFactoryPulseState(
  client: SupabaseClient
): Promise<HydratedFactoryPulseState> {
  const [
    machinesRes,
    incidentsRes,
    tasksRes,
    linksRes,
    workLogsRes,
    verificationsRes,
    timelineRes,
  ] = await Promise.all([
    client.from("machines").select("*").order("id", { ascending: true }),
    client
      .from("incidents")
      .select("*")
      .order("reported_at", { ascending: false }),
    client
      .from("maintenance_tasks")
      .select("*")
      .order("created_at", { ascending: false }),
    client.from("task_related_incidents").select("task_id, related_incident_id"),
    client.from("work_logs").select("*"),
    client.from("verification_records").select("*"),
    client
      .from("timeline_events")
      .select("*")
      .order("occurred_at", { ascending: true }),
  ]);

  const errors = [
    machinesRes.error,
    incidentsRes.error,
    tasksRes.error,
    linksRes.error,
    workLogsRes.error,
    verificationsRes.error,
    timelineRes.error,
  ].filter(Boolean);

  if (errors.length > 0) {
    throw new Error(errors[0]?.message || "Failed to load data from Supabase.");
  }

  const machineRows = (machinesRes.data || []) as MachineRow[];
  const incidentRows = (incidentsRes.data || []) as IncidentRow[];
  const taskRows = (tasksRes.data || []) as MaintenanceTaskRow[];
  const linkRows = (linksRes.data || []) as TaskRelatedIncidentRow[];
  const workLogRows = (workLogsRes.data || []) as WorkLogRow[];
  const verificationRows = (verificationsRes.data ||
    []) as VerificationRecordRow[];
  const timelineRows = (timelineRes.data || []) as TimelineEventRow[];

  const taskByIncidentId = new Map<string, string>();
  for (const t of taskRows) {
    taskByIncidentId.set(t.incident_id, t.id);
  }

  const relatedByTaskId = new Map<string, string[]>();
  for (const link of linkRows) {
    const existing = relatedByTaskId.get(link.task_id) || [];
    existing.push(link.related_incident_id);
    relatedByTaskId.set(link.task_id, existing);
  }

  const workLogByTaskId = new Map<string, WorkLogRow>();
  for (const log of workLogRows) {
    workLogByTaskId.set(log.task_id, log);
  }

  const verificationByTaskId = new Map<string, VerificationRecordRow>();
  for (const rec of verificationRows) {
    verificationByTaskId.set(rec.task_id, rec);
  }

  const machines: Machine[] = machineRows.map((row) => ({
    id: row.id,
    name: row.name,
    model: row.model,
    bay: row.bay,
    line: row.line,
    criticality: row.criticality,
    status: row.status,
    baselineVibrationMmS: Number(row.baseline_vibration_mm_s),
    simulatedReadings: {
      vibrationMmS: Number(row.vibration_mm_s),
      temperatureC: Number(row.temperature_c),
      spindleLoadPct: row.spindle_load_pct,
      lastUpdatedLabel: row.readings_updated_label,
    },
  }));

  const incidents: ShiftIncident[] = incidentRows.map((row) => ({
    id: row.id,
    machineId: row.machine_id,
    title: row.title,
    description: row.description,
    originalReportText: row.original_report_text,
    category: row.category,
    severity: row.severity,
    shift: row.shift,
    reportedBy: row.reported_by,
    reportedAt: formatIsoForDisplay(row.reported_at),
    simulatedSpotReading: row.simulated_spot_reading || undefined,
    status: row.status,
    linkedTaskId: taskByIncidentId.get(row.id),
    mockSuggestion: row.mock_suggestion || undefined,
  }));

  const tasks: MaintenanceTask[] = taskRows.map((row) => {
    const workLog = workLogByTaskId.get(row.id);
    const verification = verificationByTaskId.get(row.id);
    return {
      id: row.id,
      incidentId: row.incident_id,
      machineId: row.machine_id,
      title: row.title,
      instructions: row.instructions,
      linkedRelatedIncidentIds: relatedByTaskId.get(row.id) || [],
      priorityLevel: row.priority_level,
      assignedTo: row.assigned_to,
      createdBy: row.created_by,
      createdAt: formatIsoForDisplay(row.created_at),
      status: row.status,
      aiAssistedMatchAccepted: row.ai_assisted_match_accepted,
      repairNote: workLog
        ? {
            technicianName: workLog.technician_name,
            shift: workLog.shift,
            loggedAt: formatIsoForDisplay(workLog.logged_at),
            inspectionFindings: workLog.inspection_findings,
            rootCause: workLog.root_cause,
            repairActions: workLog.repair_actions,
            postRepairSimulatedCheck: workLog.post_repair_simulated_check,
          }
        : undefined,
      verification: verification
        ? {
            supervisorName: verification.supervisor_name,
            verifiedAt: formatIsoForDisplay(verification.verified_at),
            checklistConfirmed: verification.checklist_confirmed,
            verificationNotes: verification.verification_notes,
          }
        : undefined,
    };
  });

  const timelineEvents: TimelineEvent[] = timelineRows.map((row) => ({
    id: row.id,
    machineId: row.machine_id,
    incidentId: row.incident_id || undefined,
    taskId: row.task_id || undefined,
    type: row.event_type,
    timestamp: formatIsoForDisplay(row.occurred_at),
    shift: row.shift,
    actorName: row.actor_name,
    actorRole: row.actor_role,
    title: row.title,
    details: row.details,
    badgeText: row.badge_text || undefined,
  }));

  return { machines, incidents, tasks, timelineEvents };
}

export async function persistReportedIncident(
  client: SupabaseClient,
  params: {
    incident: ShiftIncident;
    occurredAtIso: string;
    nextMachineStatus: MachineStatus;
    nextVibrationMmS: number;
    readingsUpdatedLabel: string;
    timelineEvent: TimelineEvent;
  }
): Promise<void> {
  const {
    incident,
    occurredAtIso,
    nextMachineStatus,
    nextVibrationMmS,
    readingsUpdatedLabel,
    timelineEvent,
  } = params;

  const { error: incErr } = await client.from("incidents").insert({
    id: incident.id,
    machine_id: incident.machineId,
    title: incident.title,
    description: incident.description,
    original_report_text: incident.originalReportText,
    category: incident.category,
    severity: incident.severity,
    shift: incident.shift,
    reported_by: incident.reportedBy,
    reported_at: occurredAtIso,
    simulated_spot_reading: incident.simulatedSpotReading || null,
    status: incident.status,
    mock_suggestion: incident.mockSuggestion || null,
  });
  if (incErr) throw new Error(incErr.message);

  const { error: machErr } = await client
    .from("machines")
    .update({
      status: nextMachineStatus,
      vibration_mm_s: nextVibrationMmS,
      readings_updated_label: readingsUpdatedLabel,
    })
    .eq("id", incident.machineId);
  if (machErr) throw new Error(machErr.message);

  const { error: evtErr } = await client.from("timeline_events").insert({
    id: timelineEvent.id,
    machine_id: timelineEvent.machineId,
    incident_id: timelineEvent.incidentId || null,
    task_id: timelineEvent.taskId || null,
    event_type: timelineEvent.type,
    occurred_at: occurredAtIso,
    shift: timelineEvent.shift,
    actor_name: timelineEvent.actorName,
    actor_role: timelineEvent.actorRole,
    title: timelineEvent.title,
    details: timelineEvent.details,
    badge_text: timelineEvent.badgeText || null,
  });
  if (evtErr) throw new Error(evtErr.message);
}

export async function persistCreatedTask(
  client: SupabaseClient,
  params: {
    task: MaintenanceTask;
    createdAtIso: string;
    updatedSuggestion?: MockAISuggestion;
    timelineEvent: TimelineEvent;
  }
): Promise<void> {
  const { task, createdAtIso, updatedSuggestion, timelineEvent } = params;

  const { error: taskErr } = await client.from("maintenance_tasks").insert({
    id: task.id,
    incident_id: task.incidentId,
    machine_id: task.machineId,
    title: task.title,
    instructions: task.instructions,
    priority_level: task.priorityLevel,
    assigned_to: task.assignedTo,
    created_by: task.createdBy,
    created_at: createdAtIso,
    status: task.status,
    ai_assisted_match_accepted: task.aiAssistedMatchAccepted,
  });
  if (taskErr) throw new Error(taskErr.message);

  if (task.linkedRelatedIncidentIds.length > 0) {
    const linkPayload = task.linkedRelatedIncidentIds.map((relatedId) => ({
      task_id: task.id,
      related_incident_id: relatedId,
    }));
    const { error: linkErr } = await client
      .from("task_related_incidents")
      .insert(linkPayload);
    if (linkErr) throw new Error(linkErr.message);
  }

  const incidentUpdate: Record<string, unknown> = { status: "Task Assigned" };
  if (updatedSuggestion) {
    incidentUpdate.mock_suggestion = updatedSuggestion;
  }

  const { error: incErr } = await client
    .from("incidents")
    .update(incidentUpdate)
    .eq("id", task.incidentId);
  if (incErr) throw new Error(incErr.message);

  const { error: machErr } = await client
    .from("machines")
    .update({ status: "Under Maintenance" })
    .eq("id", task.machineId);
  if (machErr) throw new Error(machErr.message);

  const { error: evtErr } = await client.from("timeline_events").insert({
    id: timelineEvent.id,
    machine_id: timelineEvent.machineId,
    incident_id: timelineEvent.incidentId || null,
    task_id: timelineEvent.taskId || null,
    event_type: timelineEvent.type,
    occurred_at: createdAtIso,
    shift: timelineEvent.shift,
    actor_name: timelineEvent.actorName,
    actor_role: timelineEvent.actorRole,
    title: timelineEvent.title,
    details: timelineEvent.details,
    badge_text: timelineEvent.badgeText || null,
  });
  if (evtErr) throw new Error(evtErr.message);
}

export async function persistStartTask(
  client: SupabaseClient,
  taskId: string,
  incidentId: string
): Promise<void> {
  const { error: taskErr } = await client
    .from("maintenance_tasks")
    .update({ status: "In Progress" })
    .eq("id", taskId);
  if (taskErr) throw new Error(taskErr.message);

  const { error: incErr } = await client
    .from("incidents")
    .update({ status: "In Repair" })
    .eq("id", incidentId);
  if (incErr) throw new Error(incErr.message);
}

export async function persistRepairLog(
  client: SupabaseClient,
  params: {
    task: MaintenanceTask;
    loggedAtIso: string;
    nextVibrationMmS?: number;
    timelineEvent: TimelineEvent;
  }
): Promise<void> {
  const { task, loggedAtIso, nextVibrationMmS, timelineEvent } = params;
  if (!task.repairNote) return;

  const { error: logErr } = await client.from("work_logs").upsert(
    {
      task_id: task.id,
      machine_id: task.machineId,
      technician_name: task.repairNote.technicianName,
      shift: task.repairNote.shift,
      logged_at: loggedAtIso,
      inspection_findings: task.repairNote.inspectionFindings,
      root_cause: task.repairNote.rootCause,
      repair_actions: task.repairNote.repairActions,
      post_repair_simulated_check: task.repairNote.postRepairSimulatedCheck,
    },
    { onConflict: "task_id" }
  );
  if (logErr) throw new Error(logErr.message);

  const { error: taskErr } = await client
    .from("maintenance_tasks")
    .update({ status: "Pending Verification" })
    .eq("id", task.id);
  if (taskErr) throw new Error(taskErr.message);

  const { error: incErr } = await client
    .from("incidents")
    .update({ status: "Pending Verification" })
    .eq("id", task.incidentId);
  if (incErr) throw new Error(incErr.message);

  if (typeof nextVibrationMmS === "number") {
    const { error: machErr } = await client
      .from("machines")
      .update({
        vibration_mm_s: nextVibrationMmS,
        readings_updated_label: "Simulated · Post-repair check",
      })
      .eq("id", task.machineId);
    if (machErr) throw new Error(machErr.message);
  }

  const { error: evtErr } = await client.from("timeline_events").insert({
    id: timelineEvent.id,
    machine_id: timelineEvent.machineId,
    incident_id: timelineEvent.incidentId || null,
    task_id: timelineEvent.taskId || null,
    event_type: timelineEvent.type,
    occurred_at: loggedAtIso,
    shift: timelineEvent.shift,
    actor_name: timelineEvent.actorName,
    actor_role: timelineEvent.actorRole,
    title: timelineEvent.title,
    details: timelineEvent.details,
    badge_text: timelineEvent.badgeText || null,
  });
  if (evtErr) throw new Error(evtErr.message);
}

export async function persistVerificationAndClose(
  client: SupabaseClient,
  params: {
    task: MaintenanceTask;
    verifiedAtIso: string;
    nextMachineStatus: MachineStatus;
    timelineEvent: TimelineEvent;
  }
): Promise<void> {
  const { task, verifiedAtIso, nextMachineStatus, timelineEvent } = params;
  if (!task.verification) return;

  const { error: verErr } = await client.from("verification_records").upsert(
    {
      task_id: task.id,
      machine_id: task.machineId,
      supervisor_name: task.verification.supervisorName,
      verified_at: verifiedAtIso,
      checklist_confirmed: task.verification.checklistConfirmed,
      verification_notes: task.verification.verificationNotes,
    },
    { onConflict: "task_id" }
  );
  if (verErr) throw new Error(verErr.message);

  const { error: taskErr } = await client
    .from("maintenance_tasks")
    .update({ status: "Verified & Closed" })
    .eq("id", task.id);
  if (taskErr) throw new Error(taskErr.message);

  const { error: incErr } = await client
    .from("incidents")
    .update({ status: "Verified & Closed" })
    .eq("id", task.incidentId);
  if (incErr) throw new Error(incErr.message);

  const { error: machErr } = await client
    .from("machines")
    .update({ status: nextMachineStatus })
    .eq("id", task.machineId);
  if (machErr) throw new Error(machErr.message);

  const { error: evtErr } = await client.from("timeline_events").insert({
    id: timelineEvent.id,
    machine_id: timelineEvent.machineId,
    incident_id: timelineEvent.incidentId || null,
    task_id: timelineEvent.taskId || null,
    event_type: timelineEvent.type,
    occurred_at: verifiedAtIso,
    shift: timelineEvent.shift,
    actor_name: timelineEvent.actorName,
    actor_role: timelineEvent.actorRole,
    title: timelineEvent.title,
    details: timelineEvent.details,
    badge_text: timelineEvent.badgeText || null,
  });
  if (evtErr) throw new Error(evtErr.message);
}


export interface DemoWorkspaceState {
  version: 1;
  role: UserRole;
  viewedCnc04History: boolean;
  machines: Machine[];
  incidents: ShiftIncident[];
  tasks: MaintenanceTask[];
  timelineEvents: TimelineEvent[];
}

function isDemoWorkspaceState(value: unknown): value is DemoWorkspaceState {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<DemoWorkspaceState>;
  const validRole =
    candidate.role === "Operator" ||
    candidate.role === "Technician" ||
    candidate.role === "Supervisor";
  const objectArray = (items: unknown) =>
    Array.isArray(items) &&
    items.every((item) => item !== null && typeof item === "object");

  return (
    candidate.version === 1 &&
    validRole &&
    typeof candidate.viewedCnc04History === "boolean" &&
    objectArray(candidate.machines) &&
    objectArray(candidate.incidents) &&
    objectArray(candidate.tasks) &&
    objectArray(candidate.timelineEvents)
  );
}

/**
 * Anonymous users persist a private demo snapshot instead of touching the
 * shared normalized factory tables. RLS limits each row to its auth.uid().
 */
export async function fetchDemoWorkspace(
  client: SupabaseClient,
  userId: string
): Promise<DemoWorkspaceState | null> {
  const { data, error } = await client
    .from("demo_workspaces")
    .select("state")
    .eq("owner_id", userId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;
  if (!isDemoWorkspaceState(data.state)) {
    throw new Error("The saved demo workspace has an unsupported format.");
  }

  return data.state;
}

export async function saveDemoWorkspace(
  client: SupabaseClient,
  userId: string,
  state: DemoWorkspaceState
): Promise<void> {
  const { error } = await client.from("demo_workspaces").upsert(
    {
      owner_id: userId,
      state,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "owner_id" }
  );

  if (error) throw new Error(error.message);
}
