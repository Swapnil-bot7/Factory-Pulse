"use client";

import React, { createContext, useContext, useMemo, useState } from "react";
import {
  buildMockAISuggestion,
  INITIAL_INCIDENTS,
  INITIAL_MACHINES,
  INITIAL_TASKS,
  INITIAL_TIMELINE_EVENTS,
  ROLE_PERSONAS,
} from "@/data/simulatedData";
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

interface FactoryPulseContextValue {
  role: UserRole;
  setRole: (role: UserRole) => void;
  machines: Machine[];
  incidents: ShiftIncident[];
  tasks: MaintenanceTask[];
  timelineEvents: TimelineEvent[];
  demoProgress: DemoStoryProgress;
  markHistoryReviewed: () => void;
  reportIncident: (input: ReportIncidentInput) => ShiftIncident;
  createMaintenanceTask: (input: CreateTaskInput) => MaintenanceTask | null;
  startTask: (taskId: string) => void;
  logRepairNotes: (input: LogRepairInput) => void;
  verifyAndCloseTask: (input: VerifyTaskInput) => void;
  resetDemoState: () => void;
}

const FactoryPulseContext = createContext<FactoryPulseContextValue | null>(
  null
);

function formatDemoTimestamp(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const hh = String(now.getHours()).padStart(2, "0");
  const min = String(now.getMinutes()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

export function FactoryPulseProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [role, setRole] = useState<UserRole>("Operator");
  const [machines, setMachines] = useState<Machine[]>(INITIAL_MACHINES);
  const [incidents, setIncidents] =
    useState<ShiftIncident[]>(INITIAL_INCIDENTS);
  const [tasks, setTasks] = useState<MaintenanceTask[]>(INITIAL_TASKS);
  const [timelineEvents, setTimelineEvents] = useState<TimelineEvent[]>(
    INITIAL_TIMELINE_EVENTS
  );
  const [viewedCnc04History, setViewedCnc04History] = useState(false);

  const reportIncident = (input: ReportIncidentInput): ShiftIncident => {
    const timestamp = formatDemoTimestamp();
    const nextNum = 2100 + incidents.length + 1;
    const newId = `INC-${nextNum}`;

    const mockSuggestion = buildMockAISuggestion(
      input.machineId,
      input.category,
      input.title,
      input.description,
      incidents,
      timestamp
    );

    const newIncident: ShiftIncident = {
      id: newId,
      machineId: input.machineId,
      title: input.title,
      description: input.description,
      category: input.category,
      severity: input.severity,
      shift: input.shift,
      reportedBy: input.reportedBy,
      reportedAt: timestamp,
      simulatedSpotReading: input.simulatedSpotReading?.trim() || undefined,
      status: "Open",
      mockSuggestion,
    };

    setIncidents((prev) => [newIncident, ...prev]);

    // Update machine status & simulated vibration reading if numeric value is provided
    const parsedReading = input.simulatedSpotReading?.match(/(\d+(?:\.\d+)?)/);
    setMachines((prev) =>
      prev.map((m) => {
        if (m.id !== input.machineId) return m;
        const nextVibration =
          input.category === "Vibration" && parsedReading
            ? Number(parsedReading[1])
            : m.simulatedReadings.vibrationMmS;
        return {
          ...m,
          status:
            m.status === "Under Maintenance"
              ? "Under Maintenance"
              : "Attention Needed",
          simulatedReadings: {
            ...m.simulatedReadings,
            vibrationMmS: nextVibration,
            lastUpdatedLabel: "Simulated · Just now",
          },
        };
      })
    );

    const event: TimelineEvent = {
      id: `EVT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      machineId: input.machineId,
      incidentId: newId,
      type: "Incident Reported",
      timestamp,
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

    setTimelineEvents((prev) => [...prev, event]);
    return newIncident;
  };

  const createMaintenanceTask = (
    input: CreateTaskInput
  ): MaintenanceTask | null => {
    const incident = incidents.find((i) => i.id === input.incidentId);
    if (!incident) return null;

    const timestamp = formatDemoTimestamp();
    const taskNum = 300 + tasks.length + 1;
    const newTaskId = `TSK-${taskNum}`;
    const persona = ROLE_PERSONAS.Supervisor;

    const newTask: MaintenanceTask = {
      id: newTaskId,
      incidentId: incident.id,
      machineId: incident.machineId,
      title: input.title,
      instructions: input.instructions,
      linkedRelatedIncidentIds: input.linkedRelatedIncidentIds,
      priorityLevel: input.priorityLevel,
      assignedTo: input.assignedTo,
      createdBy: `${persona.name} (Supervisor)`,
      createdAt: timestamp,
      status: "Open",
      aiAssistedMatchAccepted: input.aiAssistedMatchAccepted,
    };

    setTasks((prev) => [newTask, ...prev]);

    setIncidents((prev) =>
      prev.map((inc) =>
        inc.id === incident.id
          ? {
              ...inc,
              status: "Task Assigned",
              linkedTaskId: newTaskId,
              mockSuggestion: inc.mockSuggestion
                ? { ...inc.mockSuggestion, reviewedBySupervisor: true }
                : undefined,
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
      timestamp,
      shift: persona.shift,
      actorName: persona.name,
      actorRole: "Supervisor",
      title: `${newTaskId} · ${input.title}`,
      details: `Assigned to ${input.assignedTo}.${linkedText} ${input.instructions}`,
      badgeText:
        input.linkedRelatedIncidentIds.length > 0
          ? "Task + Linked History"
          : "Task Created",
    };

    setTimelineEvents((prev) => [...prev, event]);
    setViewedCnc04History(true);
    return newTask;
  };

  const startTask = (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task || task.status !== "Open") return;

    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: "In Progress" } : t))
    );
    setIncidents((prev) =>
      prev.map((i) =>
        i.id === task.incidentId ? { ...i, status: "In Repair" } : i
      )
    );
  };

  const logRepairNotes = (input: LogRepairInput) => {
    const task = tasks.find((t) => t.id === input.taskId);
    if (!task) return;

    const timestamp = formatDemoTimestamp();
    const persona = ROLE_PERSONAS.Technician;

    setTasks((prev) =>
      prev.map((t) =>
        t.id === input.taskId
          ? {
              ...t,
              status: "Pending Verification",
              repairNote: {
                technicianName: `${persona.name} (Technician)`,
                shift: persona.shift,
                loggedAt: timestamp,
                inspectionFindings: input.inspectionFindings,
                rootCause: input.rootCause,
                repairActions: input.repairActions,
                postRepairSimulatedCheck: input.postRepairSimulatedCheck,
              },
            }
          : t
      )
    );

    setIncidents((prev) =>
      prev.map((i) =>
        i.id === task.incidentId
          ? { ...i, status: "Pending Verification" }
          : i
      )
    );

    const parsedCheck = input.postRepairSimulatedCheck.match(/(\d+(?:\.\d+)?)/);
    if (parsedCheck) {
      setMachines((prev) =>
        prev.map((m) =>
          m.id === task.machineId
            ? {
                ...m,
                simulatedReadings: {
                  ...m.simulatedReadings,
                  vibrationMmS: Number(parsedCheck[1]),
                  lastUpdatedLabel: "Simulated · Post-repair check",
                },
              }
            : m
        )
      );
    }

    const event: TimelineEvent = {
      id: `EVT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      machineId: task.machineId,
      incidentId: task.incidentId,
      taskId: task.id,
      type: "Repair Logged",
      timestamp,
      shift: persona.shift,
      actorName: persona.name,
      actorRole: "Technician",
      title: `${task.id} · Inspection & repair notes logged`,
      details: `Findings: ${input.inspectionFindings} | Root cause: ${input.rootCause} | Actions: ${input.repairActions} | Post-repair check: ${input.postRepairSimulatedCheck}`,
      badgeText: "Pending Verification",
    };

    setTimelineEvents((prev) => [...prev, event]);
  };

  const verifyAndCloseTask = (input: VerifyTaskInput) => {
    const task = tasks.find((t) => t.id === input.taskId);
    if (!task) return;

    const timestamp = formatDemoTimestamp();
    const persona = ROLE_PERSONAS.Supervisor;

    const updatedTasks = tasks.map((t) =>
      t.id === input.taskId
        ? {
            ...t,
            status: "Verified & Closed" as const,
            verification: {
              supervisorName: `${persona.name} (Supervisor)`,
              verifiedAt: timestamp,
              checklistConfirmed: input.checklistConfirmed,
              verificationNotes: input.verificationNotes,
            },
          }
        : t
    );

    const updatedIncidents = incidents.map((i) =>
      i.id === task.incidentId
        ? { ...i, status: "Verified & Closed" as const }
        : i
    );

    setTasks(updatedTasks);
    setIncidents(updatedIncidents);

    // Check if the machine still has any other open incidents or tasks
    const hasRemainingOpen = updatedIncidents.some(
      (i) => i.machineId === task.machineId && i.status !== "Verified & Closed"
    );
    const hasRemainingTasks = updatedTasks.some(
      (t) => t.machineId === task.machineId && t.status !== "Verified & Closed"
    );

    setMachines((prev) =>
      prev.map((m) => {
        if (m.id !== task.machineId) return m;
        return {
          ...m,
          status: hasRemainingTasks
            ? "Under Maintenance"
            : hasRemainingOpen
            ? "Attention Needed"
            : "Operational",
        };
      })
    );

    const event: TimelineEvent = {
      id: `EVT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      machineId: task.machineId,
      incidentId: task.incidentId,
      taskId: task.id,
      type: "Verified & Closed",
      timestamp,
      shift: persona.shift,
      actorName: persona.name,
      actorRole: "Supervisor",
      title: `${task.id} · Supervisor verified repair & closed task`,
      details: input.verificationNotes,
      badgeText: "Verified & Closed",
    };

    setTimelineEvents((prev) => [...prev, event]);
  };

  const resetDemoState = () => {
    setRole("Operator");
    setMachines(INITIAL_MACHINES);
    setIncidents(INITIAL_INCIDENTS);
    setTasks(INITIAL_TASKS);
    setTimelineEvents(INITIAL_TIMELINE_EVENTS);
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
