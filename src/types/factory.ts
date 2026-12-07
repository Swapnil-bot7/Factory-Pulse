export type UserRole = "Operator" | "Technician" | "Supervisor";

export type ShiftName =
  | "Shift A (06:00–14:00)"
  | "Shift B (14:00–22:00)"
  | "Shift C (22:00–06:00)";

export type MachineStatus =
  | "Operational"
  | "Attention Needed"
  | "Under Maintenance";

export type IncidentSeverity = "Low" | "Medium" | "High" | "Critical";

export type IncidentCategory =
  | "Vibration"
  | "Thermal"
  | "Alignment"
  | "Leak"
  | "Noise"
  | "Electrical";

export type IncidentStatus =
  | "Open"
  | "Task Assigned"
  | "In Repair"
  | "Pending Verification"
  | "Verified & Closed";

export type TaskStatus =
  | "Open"
  | "In Progress"
  | "Pending Verification"
  | "Verified & Closed";

export type TimelineEventType =
  | "Incident Reported"
  | "Task Created"
  | "Repair Logged"
  | "Verified & Closed";

export interface SimulatedReadings {
  vibrationMmS: number;
  temperatureC: number;
  spindleLoadPct: number;
  lastUpdatedLabel: string;
}

export interface Machine {
  id: string;
  name: string;
  model: string;
  bay: string;
  line: string;
  criticality: "Standard" | "High" | "Bottleneck";
  status: MachineStatus;
  simulatedReadings: SimulatedReadings;
  baselineVibrationMmS: number;
}

export interface SuggestedMatch {
  incidentId: string;
  matchScorePct: number;
  rationale: string;
}

export interface MockAISuggestion {
  generatedAt: string;
  disclaimer: string;
  summarySuggestion: string;
  suggestedChecklist: string[];
  relatedIncidents: SuggestedMatch[];
  reviewedBySupervisor: boolean;
}

export interface ShiftIncident {
  id: string;
  machineId: string;
  title: string;
  description: string;
  originalReportText: string;
  category: IncidentCategory;
  severity: IncidentSeverity;
  shift: ShiftName;
  reportedBy: string;
  reportedAt: string;
  simulatedSpotReading?: string;
  status: IncidentStatus;
  linkedTaskId?: string;
  mockSuggestion?: MockAISuggestion;
}

export interface RepairNoteEntry {
  technicianName: string;
  shift: ShiftName;
  loggedAt: string;
  inspectionFindings: string;
  rootCause: string;
  repairActions: string;
  postRepairSimulatedCheck: string;
}

export interface VerificationEntry {
  supervisorName: string;
  verifiedAt: string;
  checklistConfirmed: boolean;
  verificationNotes: string;
}

export interface MaintenanceTask {
  id: string;
  incidentId: string;
  machineId: string;
  title: string;
  instructions: string;
  linkedRelatedIncidentIds: string[];
  priorityLevel: IncidentSeverity;
  assignedTo: string;
  createdBy: string;
  createdAt: string;
  status: TaskStatus;
  repairNote?: RepairNoteEntry;
  verification?: VerificationEntry;
  aiAssistedMatchAccepted: boolean;
}

export interface TimelineEvent {
  id: string;
  machineId: string;
  incidentId?: string;
  taskId?: string;
  type: TimelineEventType;
  timestamp: string;
  shift: ShiftName;
  actorName: string;
  actorRole: UserRole;
  title: string;
  details: string;
  badgeText?: string;
}

export interface PriorityFactor {
  name: string;
  points: number;
  maxPoints: number;
  reason: string;
}

export interface PriorityScoreBreakdown {
  totalScore: number;
  tier: "Low" | "Elevated" | "High" | "Urgent";
  factors: PriorityFactor[];
  methodologyNote: string;
}

export interface RolePersona {
  role: UserRole;
  name: string;
  badgeId: string;
  shift: ShiftName;
  permissionsSummary: string;
}
