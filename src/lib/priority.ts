import {
  IncidentSeverity,
  Machine,
  MaintenanceTask,
  PriorityFactor,
  PriorityScoreBreakdown,
  ShiftIncident,
} from "@/types/factory";

const SEVERITY_POINTS: Record<IncidentSeverity, number> = {
  Low: 10,
  Medium: 20,
  High: 32,
  Critical: 40,
};

/**
 * Computes a transparent, rule-based Prototype Maintenance Priority Score (0-100)
 * for shift triage. This is NOT a failure prediction model.
 */
export function computePrototypePriorityScore(
  machine: Machine,
  incidents: ShiftIncident[],
  tasks: MaintenanceTask[]
): PriorityScoreBreakdown {
  const machineIncidents = incidents.filter((i) => i.machineId === machine.id);
  const openIncidents = machineIncidents.filter(
    (i) => i.status !== "Verified & Closed"
  );
  const machineTasks = tasks.filter(
    (t) => t.machineId === machine.id && t.status !== "Verified & Closed"
  );

  // 1. Highest active severity (up to 40 pts)
  let severityPoints = 0;
  let severityReason = "No active open incidents";
  if (openIncidents.length > 0) {
    const ordered: IncidentSeverity[] = ["Critical", "High", "Medium", "Low"];
    const highest =
      ordered.find((sev) => openIncidents.some((i) => i.severity === sev)) ??
      "Low";
    severityPoints = SEVERITY_POINTS[highest];
    severityReason = `Highest open incident severity is ${highest}`;
  }

  // 2. Recurrence across recent logs on same machine/category (up to 25 pts)
  const vibrationOrRepeatCount = machineIncidents.filter((inc) =>
    openIncidents.some((open) => open.category === inc.category)
  ).length;
  const recurrencePoints =
    openIncidents.length === 0
      ? Math.min(10, machineIncidents.length * 3)
      : Math.min(25, Math.max(0, vibrationOrRepeatCount - 1) * 10 + 5);
  const recurrenceReason =
    openIncidents.length === 0
      ? `${machineIncidents.length} historical incident(s) on record`
      : `${vibrationOrRepeatCount} total incident(s) in active category (${openIncidents[0].category})`;

  // 3. Shift carryover & unresolved queue pressure (up to 20 pts)
  let carryoverPoints = 0;
  let carryoverReason = "No unresolved tasks or carryover";
  if (openIncidents.length > 0) {
    const hasUnassigned = openIncidents.some((i) => i.status === "Open");
    const hasPendingVerification = machineTasks.some(
      (t) => t.status === "Pending Verification"
    );
    if (hasUnassigned) {
      carryoverPoints = 20;
      carryoverReason = "Open incident has no assigned maintenance task yet";
    } else if (hasPendingVerification) {
      carryoverPoints = 12;
      carryoverReason = "Repair logged; awaiting supervisor verification";
    } else {
      carryoverPoints = 15;
      carryoverReason = "Active maintenance task currently in progress";
    }
  }

  // 4. Line criticality / bottleneck impact (up to 15 pts)
  const criticalityMap: Record<Machine["criticality"], number> = {
    Standard: 5,
    High: 10,
    Bottleneck: 15,
  };
  const criticalityPoints = criticalityMap[machine.criticality];
  const criticalityReason = `${machine.criticality} line criticality (${machine.line})`;

  const factors: PriorityFactor[] = [
    {
      name: "Active Incident Severity",
      points: severityPoints,
      maxPoints: 40,
      reason: severityReason,
    },
    {
      name: "Category Recurrence",
      points: recurrencePoints,
      maxPoints: 25,
      reason: recurrenceReason,
    },
    {
      name: "Shift Carryover Status",
      points: carryoverPoints,
      maxPoints: 20,
      reason: carryoverReason,
    },
    {
      name: "Line Criticality",
      points: criticalityPoints,
      maxPoints: 15,
      reason: criticalityReason,
    },
  ];

  const totalScore = Math.min(
    100,
    factors.reduce((sum, f) => sum + f.points, 0)
  );

  let tier: PriorityScoreBreakdown["tier"] = "Low";
  if (totalScore >= 75) tier = "Urgent";
  else if (totalScore >= 55) tier = "High";
  else if (totalScore >= 30) tier = "Elevated";

  return {
    totalScore,
    tier,
    factors,
    methodologyNote:
      "Prototype Maintenance Priority Score: rule-based triage index (Severity + Recurrence + Shift Carryover + Line Criticality) to assist human prioritization. Does not predict machine failures.",
  };
}
