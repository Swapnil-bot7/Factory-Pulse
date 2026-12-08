"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  buildMockAISuggestion,
  INITIAL_INCIDENTS,
  INITIAL_MACHINES,
  INITIAL_TASKS,
  INITIAL_TIMELINE_EVENTS,
  ROLE_PERSONAS,
} from "@/data/simulatedData";
import {
  createSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import {
  fetchDemoWorkspace,
  fetchFactoryPulseState,
  fetchUserProfile,
  formatIsoForDisplay,
  persistCreatedTask,
  persistRepairLog,
  persistReportedIncident,
  persistStartTask,
  persistVerificationAndClose,
  saveDemoWorkspace,
  DemoWorkspaceState,
  UserProfileRecord,
} from "@/lib/supabaseRepository";
import {
  IncidentCategory,
  IncidentSeverity,
  Machine,
  MaintenanceTask,
  ShiftIncident,
  ShiftName,
  TimelineEvent,
  UserRole,
} from "@/types/factory";

export interface ReportIncidentInput {
  machineId: string;
  title: string;
  description: string;
  originalReportText?: string;
  category: IncidentCategory;
  severity: IncidentSeverity;
  shift: ShiftName;
  reportedBy: string;
  simulatedSpotReading?: string;
}

export interface CreateTaskInput {
  incidentId: string;
  title: string;
  instructions: string;
  priorityLevel: IncidentSeverity;
  assignedTo: string;
  linkedRelatedIncidentIds: string[];
  aiAssistedMatchAccepted: boolean;
}

export interface LogRepairInput {
  taskId: string;
  inspectionFindings: string;
  rootCause: string;
  repairActions: string;
  postRepairSimulatedCheck: string;
}

export interface VerifyTaskInput {
  taskId: string;
  verificationNotes: string;
  checklistConfirmed: boolean;
}

export interface DemoStoryProgress {
  step1ReportedCnc04: boolean;
  step2ViewedRelatedHistory: boolean;
  step3SupervisorCreatedTask: boolean;
  step4TechnicianLoggedRepair: boolean;
  step5SupervisorVerifiedClosed: boolean;
  step6TimelineComplete: boolean;
  activeCnc04IncidentId?: string;
  activeCnc04TaskId?: string;
}

export type DataSourceMode = "demo" | "supabase";

interface FactoryPulseContextValue {
  role: UserRole;
  setRole: (role: UserRole) => void;
  authProfile: UserProfileRecord | null;
  authLoading: boolean;
  isAnonymousSession: boolean;
  signOut: () => Promise<void>;
  dataSourceMode: DataSourceMode;
  isLoading: boolean;
  isSaving: boolean;
  syncError: string | null;
  clearSyncError: () => void;
  refreshFromDatabase: () => Promise<void>;
  machines: Machine[];
  incidents: ShiftIncident[];
  tasks: MaintenanceTask[];
  timelineEvents: TimelineEvent[];
  demoProgress: DemoStoryProgress;
  markHistoryReviewed: () => void;
  reportIncident: (input: ReportIncidentInput) => Promise<ShiftIncident>;
  createMaintenanceTask: (
    input: CreateTaskInput
  ) => Promise<MaintenanceTask | null>;
  startTask: (taskId: string) => Promise<void>;
  logRepairNotes: (input: LogRepairInput) => Promise<void>;
  verifyAndCloseTask: (input: VerifyTaskInput) => Promise<void>;
  resetDemoState: () => Promise<void>;
}

const FactoryPulseContext = createContext<FactoryPulseContextValue | null>(
  null
);

function nextNumericSuffix(ids: string[], prefix: string, floor: number): number {
  let maxVal = floor;
  for (const id of ids) {
    if (id.startsWith(prefix)) {
      const n = Number(id.slice(prefix.length));
      if (Number.isFinite(n) && n > maxVal) {
        maxVal = n;
      }
    }
  }
  return maxVal + 1;
}

export function FactoryPulseProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabaseConfigured = isSupabaseConfigured();
  const [dataSourceMode] = useState<DataSourceMode>(
    supabaseConfigured ? "supabase" : "demo"
  );
  const [authLoading, setAuthLoading] = useState<boolean>(supabaseConfigured);
  const [authProfile, setAuthProfile] = useState<UserProfileRecord | null>(null);
  const [isAnonymousSession, setIsAnonymousSession] = useState(false);
  const [workspaceReady, setWorkspaceReady] = useState(false);
  const [workspaceOwnerId, setWorkspaceOwnerId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [demoRole, setDemoRole] = useState<UserRole>("Operator");
  const [machines, setMachines] = useState<Machine[]>(
    supabaseConfigured ? [] : INITIAL_MACHINES
  );
  const [incidents, setIncidents] = useState<ShiftIncident[]>(
    supabaseConfigured ? [] : INITIAL_INCIDENTS
  );
  const [tasks, setTasks] = useState<MaintenanceTask[]>(
    supabaseConfigured ? [] : INITIAL_TASKS
  );
  const [timelineEvents, setTimelineEvents] = useState<TimelineEvent[]>(
    supabaseConfigured ? [] : INITIAL_TIMELINE_EVENTS
  );
  const [viewedCnc04History, setViewedCnc04History] = useState(false);

  const role: UserRole =
    dataSourceMode === "supabase" && !isAnonymousSession
      ? authProfile?.role ?? "Operator"
      : demoRole;

  const setRole = useCallback(
    (nextRole: UserRole) => {
      if (dataSourceMode === "demo" || isAnonymousSession) {
        setDemoRole(nextRole);
      }
    },
    [dataSourceMode, isAnonymousSession]
  );

  const refreshFromDatabase = useCallback(async () => {
    const client = createSupabaseBrowserClient();
    if (!client) return;

    setIsLoading(true);
    setSyncError(null);
    try {
      if (isAnonymousSession && workspaceOwnerId) {
        const workspace = await fetchDemoWorkspace(client, workspaceOwnerId);
        if (workspace) {
          setDemoRole(workspace.role);
          setViewedCnc04History(workspace.viewedCnc04History);
          setMachines(workspace.machines);
          setIncidents(workspace.incidents);
          setTasks(workspace.tasks);
          setTimelineEvents(workspace.timelineEvents);
        }
        return;
      }
      const hydrated = await fetchFactoryPulseState(client);
      setMachines(hydrated.machines);
      setIncidents(hydrated.incidents);
      setTasks(hydrated.tasks);
      setTimelineEvents(hydrated.timelineEvents);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to load records from Supabase.";
      setSyncError(
        `${message} Verify migrations 001, 002, and 003 are applied and your profile/workspace is available.`
      );
    } finally {
      setIsLoading(false);
    }
  }, [isAnonymousSession, workspaceOwnerId]);

  const syncAuthAndData = useCallback(async () => {
    const client = createSupabaseBrowserClient();
    if (!client) return;

    setAuthLoading(true);
    setWorkspaceReady(false);
    setSyncError(null);
    try {
      const {
        data: { user },
        error: userErr,
      } = await client.auth.getUser();

      // Supabase returns AuthSessionMissingError when a browser has no saved
      // session yet. Treat that as the normal first-visit guest flow.
      if (userErr && user) throw new Error(userErr.message);
      if (!user) {
        const { error: guestError } = await client.auth.signInAnonymously();
        if (guestError) {
          setSyncError(`Guest session could not start: ${guestError.message}. Enable anonymous sign-ins in Supabase Authentication settings.`);
          setAuthLoading(false);
        }
        return;
      }

      if (user.is_anonymous) {
        // Guest workspaces are keyed by auth.uid(); they do not need staff profiles.
        const workspace = await fetchDemoWorkspace(client, user.id);
        const initialState: DemoWorkspaceState = workspace ?? {
          version: 1,
          role: "Operator",
          viewedCnc04History: false,
          machines: INITIAL_MACHINES,
          incidents: INITIAL_INCIDENTS,
          tasks: INITIAL_TASKS,
          timelineEvents: INITIAL_TIMELINE_EVENTS,
        };
        if (!workspace) await saveDemoWorkspace(client, user.id, initialState);
        setAuthProfile(null);
        setWorkspaceOwnerId(user.id);
        setIsAnonymousSession(true);
        setDemoRole(initialState.role);
        setViewedCnc04History(initialState.viewedCnc04History);
        setMachines(initialState.machines);
        setIncidents(initialState.incidents);
        setTasks(initialState.tasks);
        setTimelineEvents(initialState.timelineEvents);
        setWorkspaceReady(true);
        setAuthLoading(false);
        return;
      }

      setWorkspaceOwnerId(null);
      const profile = await fetchUserProfile(client, user.id);
      if (!profile) {
        setAuthProfile(null);
        setIsAnonymousSession(false);
        setSyncError(
          "Signed in, but no matching row was found in public.profiles. Ensure migration 002_auth_profiles_and_rls.sql has been applied."
        );
        setAuthLoading(false);
        return;
      }
      setAuthProfile(profile);

      setIsAnonymousSession(false);
      setWorkspaceReady(false);
      setAuthLoading(false);
      const hydrated = await fetchFactoryPulseState(client);
      setMachines(hydrated.machines);
      setIncidents(hydrated.incidents);
      setTasks(hydrated.tasks);
      setTimelineEvents(hydrated.timelineEvents);
    } catch (err) {
      setSyncError(
        err instanceof Error
          ? err.message
          : "Failed to verify Supabase authentication session."
      );
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!supabaseConfigured) return;
    const client = createSupabaseBrowserClient();
    if (!client) return;

    void syncAuthAndData();

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange(() => {
      void syncAuthAndData();
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [supabaseConfigured, syncAuthAndData]);

  useEffect(() => {
    if (!isAnonymousSession || !workspaceReady || !workspaceOwnerId) return;
    const client = createSupabaseBrowserClient();
    if (!client) return;
    const snapshot: DemoWorkspaceState = {
      version: 1,
      role: demoRole,
      viewedCnc04History,
      machines,
      incidents,
      tasks,
      timelineEvents,
    };
    const timer = window.setTimeout(() => {
      setIsSaving(true);
      void saveDemoWorkspace(client, workspaceOwnerId, snapshot)
        .catch((err: unknown) => {
          setSyncError(err instanceof Error ? err.message : "Unable to save demo workspace.");
        })
        .finally(() => setIsSaving(false));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [isAnonymousSession, workspaceReady, workspaceOwnerId, demoRole, viewedCnc04History, machines, incidents, tasks, timelineEvents]);

  const signOut = async () => {
    const client = createSupabaseBrowserClient();
    if (!client) return;
    await client.auth.signOut();
    setAuthProfile(null);
    setMachines([]);
    setIncidents([]);
    setTasks([]);
    setTimelineEvents([]);
  };

  const activeActorDisplay = (fallbackRole: UserRole) => {
    if (dataSourceMode === "supabase" && authProfile && !isAnonymousSession) {
      return {
        full: `${authProfile.fullName} (${authProfile.role})`,
        short: authProfile.fullName,
        shift: ROLE_PERSONAS[authProfile.role].shift,
      };
    }
    const persona = ROLE_PERSONAS[fallbackRole];
    return {
      full: `${persona.name} (${persona.role})`,
      short: persona.name,
      shift: persona.shift,
    };
  };

  const reportIncident = async (
    input: ReportIncidentInput
  ): Promise<ShiftIncident> => {
    const nowIso = new Date().toISOString();
    const displayTimestamp = formatIsoForDisplay(nowIso);
    const nextNum = nextNumericSuffix(
      incidents.map((i) => i.id),
      "INC-",
      2100
    );
    const newId = `INC-${nextNum}`;

    const mockSuggestion = buildMockAISuggestion(
      input.machineId,
      input.category,
      input.title,
      input.description,
      incidents,
      displayTimestamp
    );

    const originalReportText =
      input.originalReportText?.trim() ||
      `${input.title.trim()} — ${input.description.trim()}`;

    const newIncident: ShiftIncident = {
      id: newId,
      machineId: input.machineId,
      title: input.title,
      description: input.description,
      originalReportText,
      category: input.category,
      severity: input.severity,
      shift: input.shift,
      reportedBy: input.reportedBy,
      reportedAt: displayTimestamp,
      simulatedSpotReading: input.simulatedSpotReading?.trim() || undefined,
      status: "Open",
      mockSuggestion,
    };

    const targetMachine = machines.find((m) => m.id === input.machineId);
    const parsedReading = input.simulatedSpotReading?.match(/(\d+(?:\.\d+)?)/);
    const nextVibration =
      input.category === "Vibration" && parsedReading
        ? Number(parsedReading[1])
        : targetMachine?.simulatedReadings.vibrationMmS ?? 0;
    const nextMachineStatus =
      targetMachine?.status === "Under Maintenance"
        ? "Under Maintenance"
        : "Attention Needed";
    const readingsUpdatedLabel = "Simulated · Just now";

    const event: TimelineEvent = {
      id: `EVT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      machineId: input.machineId,
      incidentId: newId,
      type: "Incident Reported",
      timestamp: displayTimestamp,
      shift: input.shift,
      actorName: input.reportedBy.replace(/\s*\(.*\)$/, ""),
      actorRole: role,
      title: `${newId} · ${input.title}`,
      details: `${input.description}${
        input.simulatedSpotReading
          ? ` (Simulated spot reading: ${input.simulatedSpotReading})`
          : ""
      }`,
      badgeText: `${input.severity} · ${input.category}`,
    };

    const client = createSupabaseBrowserClient();
    if (client && !isAnonymousSession) {
      setIsSaving(true);
      setSyncError(null);
      try {
        await persistReportedIncident(client, {
          incident: newIncident,
          occurredAtIso: nowIso,
          nextMachineStatus,
          nextVibrationMmS: nextVibration,
          readingsUpdatedLabel,
          timelineEvent: event,
        });
      } catch (err) {
        setSyncError(
          err instanceof Error
            ? `Failed to save incident to Supabase: ${err.message}`
            : "Failed to save incident to Supabase."
        );
        setIsSaving(false);
        throw err;
      }
      setIsSaving(false);
    }

    setIncidents((prev) => [newIncident, ...prev]);
    setMachines((prev) =>
      prev.map((m) =>
        m.id !== input.machineId
          ? m
          : {
              ...m,
              status: nextMachineStatus,
              simulatedReadings: {
                ...m.simulatedReadings,
                vibrationMmS: nextVibration,
                lastUpdatedLabel: readingsUpdatedLabel,
              },
            }
      )
    );
    setTimelineEvents((prev) => [...prev, event]);
    return newIncident;
  };

  const createMaintenanceTask = async (
    input: CreateTaskInput
  ): Promise<MaintenanceTask | null> => {
    const incident = incidents.find((i) => i.id === input.incidentId);
    if (!incident) return null;

    const nowIso = new Date().toISOString();
    const displayTimestamp = formatIsoForDisplay(nowIso);
    const taskNum = nextNumericSuffix(
      tasks.map((t) => t.id),
      "TSK-",
      302
    );
    const newTaskId = `TSK-${taskNum}`;
    const actor = activeActorDisplay("Supervisor");

    const newTask: MaintenanceTask = {
      id: newTaskId,
      incidentId: incident.id,
      machineId: incident.machineId,
      title: input.title,
      instructions: input.instructions,
      linkedRelatedIncidentIds: input.linkedRelatedIncidentIds,
      priorityLevel: input.priorityLevel,
      assignedTo: input.assignedTo,
      createdBy: actor.full,
      createdAt: displayTimestamp,
      status: "Open",
      aiAssistedMatchAccepted: input.aiAssistedMatchAccepted,
    };

    const linkedText =
      input.linkedRelatedIncidentIds.length > 0
        ? ` Linked prior incident(s): ${input.linkedRelatedIncidentIds.join(", ")}.`
        : "";

    const event: TimelineEvent = {
      id: `EVT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      machineId: incident.machineId,
      incidentId: incident.id,
      taskId: newTaskId,
      type: "Task Created",
      timestamp: displayTimestamp,
      shift: actor.shift,
      actorName: actor.short,
      actorRole: "Supervisor",
      title: `${newTaskId} · ${input.title}`,
      details: `Assigned to ${input.assignedTo}.${linkedText} ${input.instructions}`,
      badgeText:
        input.linkedRelatedIncidentIds.length > 0
          ? "Task + Linked History"
          : "Task Created",
    };

    const updatedSuggestion = incident.mockSuggestion
      ? { ...incident.mockSuggestion, reviewedBySupervisor: true }
      : undefined;

    const client = createSupabaseBrowserClient();
    if (client && !isAnonymousSession) {
      setIsSaving(true);
      setSyncError(null);
      try {
        await persistCreatedTask(client, {
          task: newTask,
          createdAtIso: nowIso,
          updatedSuggestion,
          timelineEvent: event,
        });
      } catch (err) {
        setSyncError(
          err instanceof Error
            ? `Failed to create task in Supabase: ${err.message}`
            : "Failed to create task in Supabase."
        );
        setIsSaving(false);
        throw err;
      }
      setIsSaving(false);
    }

    setTasks((prev) => [newTask, ...prev]);
    setIncidents((prev) =>
      prev.map((inc) =>
        inc.id === incident.id
          ? {
              ...inc,
              status: "Task Assigned",
              linkedTaskId: newTaskId,
              mockSuggestion: updatedSuggestion,
            }
          : inc
      )
    );
    setMachines((prev) =>
      prev.map((m) =>
        m.id === incident.machineId
          ? { ...m, status: "Under Maintenance" }
          : m
      )
    );
    setTimelineEvents((prev) => [...prev, event]);
    setViewedCnc04History(true);
    return newTask;
  };

  const startTask = async (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task || task.status !== "Open") return;

    const client = createSupabaseBrowserClient();
    if (client && !isAnonymousSession) {
      setIsSaving(true);
      setSyncError(null);
      try {
        await persistStartTask(client, taskId, task.incidentId);
      } catch (err) {
        setSyncError(
          err instanceof Error
            ? `Failed to update task status in Supabase: ${err.message}`
            : "Failed to update task status in Supabase."
        );
        setIsSaving(false);
        return;
      }
      setIsSaving(false);
    }

    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: "In Progress" } : t))
    );
    setIncidents((prev) =>
      prev.map((i) =>
        i.id === task.incidentId ? { ...i, status: "In Repair" } : i
      )
    );
  };

  const logRepairNotes = async (input: LogRepairInput) => {
    const task = tasks.find((t) => t.id === input.taskId);
    if (!task) return;

    const nowIso = new Date().toISOString();
    const displayTimestamp = formatIsoForDisplay(nowIso);
    const actor = activeActorDisplay("Technician");

    const updatedTask: MaintenanceTask = {
      ...task,
      status: "Pending Verification",
      repairNote: {
        technicianName: actor.full,
        shift: actor.shift,
        loggedAt: displayTimestamp,
        inspectionFindings: input.inspectionFindings,
        rootCause: input.rootCause,
        repairActions: input.repairActions,
        postRepairSimulatedCheck: input.postRepairSimulatedCheck,
      },
    };

    const parsedCheck = input.postRepairSimulatedCheck.match(/(\d+(?:\.\d+)?)/);
    const nextVibration = parsedCheck ? Number(parsedCheck[1]) : undefined;

    const event: TimelineEvent = {
      id: `EVT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      machineId: task.machineId,
      incidentId: task.incidentId,
      taskId: task.id,
      type: "Repair Logged",
      timestamp: displayTimestamp,
      shift: actor.shift,
      actorName: actor.short,
      actorRole: "Technician",
      title: `${task.id} · Inspection & repair notes logged`,
      details: `Findings: ${input.inspectionFindings} | Root cause: ${input.rootCause} | Actions: ${input.repairActions} | Post-repair check: ${input.postRepairSimulatedCheck}`,
      badgeText: "Pending Verification",
    };

    const client = createSupabaseBrowserClient();
    if (client && !isAnonymousSession) {
      setIsSaving(true);
      setSyncError(null);
      try {
        await persistRepairLog(client, {
          task: updatedTask,
          loggedAtIso: nowIso,
          nextVibrationMmS: nextVibration,
          timelineEvent: event,
        });
      } catch (err) {
        setSyncError(
          err instanceof Error
            ? `Failed to save work log to Supabase: ${err.message}`
            : "Failed to save work log to Supabase."
        );
        setIsSaving(false);
        return;
      }
      setIsSaving(false);
    }

    setTasks((prev) =>
      prev.map((t) => (t.id === input.taskId ? updatedTask : t))
    );
    setIncidents((prev) =>
      prev.map((i) =>
        i.id === task.incidentId
          ? { ...i, status: "Pending Verification" }
          : i
      )
    );
    if (typeof nextVibration === "number") {
      setMachines((prev) =>
        prev.map((m) =>
          m.id === task.machineId
            ? {
                ...m,
                simulatedReadings: {
                  ...m.simulatedReadings,
                  vibrationMmS: nextVibration,
                  lastUpdatedLabel: "Simulated · Post-repair check",
                },
              }
            : m
        )
      );
    }
    setTimelineEvents((prev) => [...prev, event]);
  };

  const verifyAndCloseTask = async (input: VerifyTaskInput) => {
    const task = tasks.find((t) => t.id === input.taskId);
    if (!task) return;

    const nowIso = new Date().toISOString();
    const displayTimestamp = formatIsoForDisplay(nowIso);
    const actor = activeActorDisplay("Supervisor");

    const updatedTask: MaintenanceTask = {
      ...task,
      status: "Verified & Closed",
      verification: {
        supervisorName: actor.full,
        verifiedAt: displayTimestamp,
        checklistConfirmed: input.checklistConfirmed,
        verificationNotes: input.verificationNotes,
      },
    };

    const updatedTasks = tasks.map((t) =>
      t.id === input.taskId ? updatedTask : t
    );
    const updatedIncidents = incidents.map((i) =>
      i.id === task.incidentId
        ? { ...i, status: "Verified & Closed" as const }
        : i
    );

    const hasRemainingOpen = updatedIncidents.some(
      (i) => i.machineId === task.machineId && i.status !== "Verified & Closed"
    );
    const hasRemainingTasks = updatedTasks.some(
      (t) => t.machineId === task.machineId && t.status !== "Verified & Closed"
    );
    const nextMachineStatus = hasRemainingTasks
      ? "Under Maintenance"
      : hasRemainingOpen
      ? "Attention Needed"
      : "Operational";

    const event: TimelineEvent = {
      id: `EVT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      machineId: task.machineId,
      incidentId: task.incidentId,
      taskId: task.id,
      type: "Verified & Closed",
      timestamp: displayTimestamp,
      shift: actor.shift,
      actorName: actor.short,
      actorRole: "Supervisor",
      title: `${task.id} · Supervisor verified repair & closed task`,
      details: input.verificationNotes,
      badgeText: "Verified & Closed",
    };

    const client = createSupabaseBrowserClient();
    if (client && !isAnonymousSession) {
      setIsSaving(true);
      setSyncError(null);
      try {
        await persistVerificationAndClose(client, {
          task: updatedTask,
          verifiedAtIso: nowIso,
          nextMachineStatus,
          timelineEvent: event,
        });
      } catch (err) {
        setSyncError(
          err instanceof Error
            ? `Failed to save verification record to Supabase: ${err.message}`
            : "Failed to save verification record to Supabase."
        );
        setIsSaving(false);
        return;
      }
      setIsSaving(false);
    }

    setTasks(updatedTasks);
    setIncidents(updatedIncidents);
    setMachines((prev) =>
      prev.map((m) =>
        m.id !== task.machineId ? m : { ...m, status: nextMachineStatus }
      )
    );
    setTimelineEvents((prev) => [...prev, event]);
  };

  const resetDemoState = async () => {
    if (dataSourceMode === "supabase" && !isAnonymousSession) {
      await refreshFromDatabase();
      return;
    }
    setMachines(INITIAL_MACHINES);
    setIncidents(INITIAL_INCIDENTS);
    setTasks(INITIAL_TASKS);
    setTimelineEvents(INITIAL_TIMELINE_EVENTS);
    setDemoRole("Operator");
    setViewedCnc04History(false);
  };

  const demoProgress = useMemo<DemoStoryProgress>(() => {
    const seededIds = new Set(INITIAL_INCIDENTS.map((i) => i.id));
    const newCnc04Incident = incidents.find(
      (i) => i.machineId === "CNC-04" && !seededIds.has(i.id)
    );
    const activeTask = newCnc04Incident?.linkedTaskId
      ? tasks.find((t) => t.id === newCnc04Incident.linkedTaskId)
      : undefined;

    const step1 = Boolean(newCnc04Incident);
    const step2 = step1 && (viewedCnc04History || Boolean(activeTask));
    const step3 = Boolean(activeTask);
    const step4 = Boolean(activeTask?.repairNote);
    const step5 = activeTask?.status === "Verified & Closed";
    const step6 = step5;

    return {
      step1ReportedCnc04: step1,
      step2ViewedRelatedHistory: step2,
      step3SupervisorCreatedTask: step3,
      step4TechnicianLoggedRepair: step4,
      step5SupervisorVerifiedClosed: step5,
      step6TimelineComplete: step6,
      activeCnc04IncidentId: newCnc04Incident?.id,
      activeCnc04TaskId: activeTask?.id,
    };
  }, [incidents, tasks, viewedCnc04History]);

  return (
    <FactoryPulseContext.Provider
      value={{
        role,
        setRole,
        authProfile,
        authLoading,
        isAnonymousSession,
        signOut,
        dataSourceMode,
        isLoading,
        isSaving,
        syncError,
        clearSyncError: () => setSyncError(null),
        refreshFromDatabase,
        machines,
        incidents,
        tasks,
        timelineEvents,
        demoProgress,
        markHistoryReviewed: () => setViewedCnc04History(true),
        reportIncident,
        createMaintenanceTask,
        startTask,
        logRepairNotes,
        verifyAndCloseTask,
        resetDemoState,
      }}
    >
      {children}
    </FactoryPulseContext.Provider>
  );
}

export function useFactoryPulse() {
  const ctx = useContext(FactoryPulseContext);
  if (!ctx) {
    throw new Error("useFactoryPulse must be used within FactoryPulseProvider");
  }
  return ctx;
}
