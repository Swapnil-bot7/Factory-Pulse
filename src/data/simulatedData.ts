import {
  Machine,
  MaintenanceTask,
  MockAISuggestion,
  RolePersona,
  ShiftIncident,
  TimelineEvent,
} from "@/types/factory";

export const ROLE_PERSONAS: Record<RolePersona["role"], RolePersona> = {
  Operator: {
    role: "Operator",
    name: "Maya Lin",
    badgeId: "OP-114",
    shift: "Shift A (06:00–14:00)",
    permissionsSummary:
      "Submit shift incident reports, log simulated spot readings, and view machine timelines.",
  },
  Technician: {
    role: "Technician",
    name: "Carlos Vega",
    badgeId: "TECH-208",
    shift: "Shift A (06:00–14:00)",
    permissionsSummary:
      "Inspect assigned maintenance tasks, record root cause & repair notes, and submit for verification.",
  },
  Supervisor: {
    role: "Supervisor",
    name: "Priya Nair",
    badgeId: "SUP-042",
    shift: "Shift A (06:00–14:00)",
    permissionsSummary:
      "Review mock AI incident matches, create maintenance tasks, and verify & close completed repairs.",
  },
};

export const INITIAL_MACHINES: Machine[] = [
  {
    id: "CNC-04",
    name: "CNC-04 · Vertical Machining Center",
    model: "Haas VF-4SS (Simulated Asset)",
    bay: "Bay 2",
    line: "Spindle Line A",
    criticality: "Bottleneck",
    status: "Operational",
    baselineVibrationMmS: 1.9,
    simulatedReadings: {
      vibrationMmS: 2.1,
      temperatureC: 43,
      spindleLoadPct: 64,
      lastUpdatedLabel: "Simulated · 5m ago",
    },
  },
  {
    id: "PRESS-01",
    name: "PRESS-01 · 250T Hydraulic Press",
    model: "Schuler H-250 (Simulated Asset)",
    bay: "Bay 1",
    line: "Stamping Line",
    criticality: "High",
    status: "Attention Needed",
    baselineVibrationMmS: 2.4,
    simulatedReadings: {
      vibrationMmS: 2.6,
      temperatureC: 56,
      spindleLoadPct: 78,
      lastUpdatedLabel: "Simulated · 12m ago",
    },
  },
  {
    id: "CNC-02",
    name: "CNC-02 · Precision Turning Center",
    model: "Mazak QT-250 (Simulated Asset)",
    bay: "Bay 2",
    line: "Spindle Line A",
    criticality: "Standard",
    status: "Operational",
    baselineVibrationMmS: 1.5,
    simulatedReadings: {
      vibrationMmS: 1.4,
      temperatureC: 39,
      spindleLoadPct: 52,
      lastUpdatedLabel: "Simulated · 8m ago",
    },
  },
  {
    id: "ROBOT-03",
    name: "ROBOT-03 · 6-Axis Weld Cell",
    model: "Fanuc ArcMate 120iC (Simulated Asset)",
    bay: "Bay 3",
    line: "Subframe Assembly",
    criticality: "High",
    status: "Operational",
    baselineVibrationMmS: 1.1,
    simulatedReadings: {
      vibrationMmS: 1.2,
      temperatureC: 37,
      spindleLoadPct: 48,
      lastUpdatedLabel: "Simulated · 15m ago",
    },
  },
  {
    id: "CONV-02",
    name: "CONV-02 · Final Inspection Conveyor",
    model: "Dorner 3200 Series (Simulated Asset)",
    bay: "Bay 4",
    line: "Pack & QA",
    criticality: "Standard",
    status: "Operational",
    baselineVibrationMmS: 1.3,
    simulatedReadings: {
      vibrationMmS: 1.3,
      temperatureC: 31,
      spindleLoadPct: 41,
      lastUpdatedLabel: "Simulated · 4m ago",
    },
  },
];

export const INITIAL_INCIDENTS: ShiftIncident[] = [
  {
    id: "INC-2041",
    machineId: "CNC-04",
    title: "High-frequency spindle chatter during 4140 steel roughing",
    description:
      "Operator noted rhythmic vibration and audible chatter when ramping spindle above 7,500 RPM on pocket roughing pass. Surface finish showed faint chatter marks.",
    originalReportText:
      "High-frequency spindle chatter during 4140 steel roughing — Operator noted rhythmic vibration and audible chatter when ramping spindle above 7,500 RPM on pocket roughing pass. Surface finish showed faint chatter marks.",
    category: "Vibration",
    severity: "Medium",
    shift: "Shift B (14:00–22:00)",
    reportedBy: "Devon Brooks (Operator)",
    reportedAt: "2026-11-28 18:40",
    simulatedSpotReading: "4.6 mm/s RMS (Simulated)",
    status: "Verified & Closed",
    linkedTaskId: "TSK-291",
  },
  {
    id: "INC-2068",
    machineId: "CNC-04",
    title: "Intermittent table & spindle vibration at 8,500 RPM",
    description:
      "Night shift reported renewed vibration spikes during finishing cuts on housing bracket batch. Vibration subsided after feed override reduced to 80%, flagged for follow-up across shifts.",
    originalReportText:
      "Intermittent table & spindle vibration at 8,500 RPM — Night shift reported renewed vibration spikes during finishing cuts on housing bracket batch. Vibration subsided after feed override reduced to 80%, flagged for follow-up across shifts.",
    category: "Vibration",
    severity: "High",
    shift: "Shift C (22:00–06:00)",
    reportedBy: "Elena Ortiz (Operator)",
    reportedAt: "2026-12-04 03:15",
    simulatedSpotReading: "5.4 mm/s RMS (Simulated)",
    status: "Verified & Closed",
    linkedTaskId: "TSK-298",
  },
  {
    id: "INC-2089",
    machineId: "PRESS-01",
    title: "Minor hydraulic manifold weep & elevated oil temp",
    description:
      "Slow hydraulic fluid weeping observed near proportional valve block B during continuous stamping run. Drip tray placed; pressure remains within tolerance.",
    originalReportText:
      "Minor hydraulic manifold weep & elevated oil temp — Slow hydraulic fluid weeping observed near proportional valve block B during continuous stamping run. Drip tray placed; pressure remains within tolerance.",
    category: "Leak",
    severity: "Medium",
    shift: "Shift C (22:00–06:00)",
    reportedBy: "Samir Patel (Operator)",
    reportedAt: "2026-12-07 04:50",
    simulatedSpotReading: "56 °C oil temp (Simulated)",
    status: "Task Assigned",
    linkedTaskId: "TSK-302",
    mockSuggestion: {
      generatedAt: "2026-12-07 04:51",
      disclaimer:
        "Mock AI Suggestion — Requires Human Review before creating or modifying work orders.",
      summarySuggestion:
        "Valve block B O-ring wear pattern matches prior thermal expansion weep checks on PRESS-01.",
      suggestedChecklist: [
        "Inspect valve block B mounting torque and flange O-rings",
        "Check hydraulic oil cooler fins for dust buildup",
        "Verify manifold pressure stability for 10 cycles after reseal",
      ],
      relatedIncidents: [],
      reviewedBySupervisor: true,
    },
  },
  {
    id: "INC-2074",
    machineId: "ROBOT-03",
    title: "Wire feeder tension hesitation on weld seam #4",
    description:
      "Brief wire feed slip triggered arc-fault warning twice during shift changeover. Liner blown clean and spool re-seated.",
    originalReportText:
      "Wire feeder tension hesitation on weld seam #4 — Brief wire feed slip triggered arc-fault warning twice during shift changeover. Liner blown clean and spool re-seated.",
    category: "Alignment",
    severity: "Low",
    shift: "Shift A (06:00–14:00)",
    reportedBy: "Maya Lin (Operator)",
    reportedAt: "2026-12-05 11:20",
    simulatedSpotReading: "Feed current 3.1 A (Simulated)",
    status: "Verified & Closed",
    linkedTaskId: "TSK-299",
  },
];

export const INITIAL_TASKS: MaintenanceTask[] = [
  {
    id: "TSK-291",
    incidentId: "INC-2041",
    machineId: "CNC-04",
    title: "Inspect CNC-04 toolholder balance & drawbar clamp force",
    instructions:
      "Check spindle taper runout, test drawbar pull force, and inspect roughing toolholder T-12 for imbalance.",
    linkedRelatedIncidentIds: [],
    priorityLevel: "Medium",
    assignedTo: "Carlos Vega (Technician)",
    createdBy: "Priya Nair (Supervisor)",
    createdAt: "2026-11-28 19:15",
    status: "Verified & Closed",
    aiAssistedMatchAccepted: false,
    repairNote: {
      technicianName: "Carlos Vega (Technician)",
      shift: "Shift B (14:00–22:00)",
      loggedAt: "2026-11-28 20:45",
      inspectionFindings:
        "Toolholder T-12 collet nut showed uneven wear and slight chip packing in taper.",
      rootCause: "Contaminated taper & worn collet assembly on T-12.",
      repairActions:
        "Cleaned CAT-40 spindle taper, replaced collet nut on T-12, verified drawbar force at spec.",
      postRepairSimulatedCheck: "1.9 mm/s RMS at 8,000 RPM (Simulated)",
    },
    verification: {
      supervisorName: "Priya Nair (Supervisor)",
      verifiedAt: "2026-11-28 21:20",
      checklistConfirmed: true,
      verificationNotes:
        "Test cut verified clean finish; cleared CNC-04 for Shift C handoff.",
    },
  },
  {
    id: "TSK-298",
    incidentId: "INC-2068",
    machineId: "CNC-04",
    title: "Check Y-axis gibs & spindle bearing preload on CNC-04",
    instructions:
      "Inspect Y-axis way gib tension and check spindle bearing noise/vibration across 4,000–10,000 RPM sweep.",
    linkedRelatedIncidentIds: ["INC-2041"],
    priorityLevel: "High",
    assignedTo: "Carlos Vega (Technician)",
    createdBy: "Priya Nair (Supervisor)",
    createdAt: "2026-12-04 06:30",
    status: "Verified & Closed",
    aiAssistedMatchAccepted: true,
    repairNote: {
      technicianName: "Carlos Vega (Technician)",
      shift: "Shift A (06:00–14:00)",
      loggedAt: "2026-12-04 09:10",
      inspectionFindings:
        "Found Y-axis gib lock screw slightly backed out; minor resonance around 8,500 RPM under load.",
      rootCause:
        "Loosened Y-axis gib lock screw; early wear suspected on spindle front bearing spacer if vibration recurs.",
      repairActions:
        "Adjusted and torqued Y-axis gib lock screw with threadlocker. Logged watch note for next 5 shifts.",
      postRepairSimulatedCheck: "2.1 mm/s RMS at 8,500 RPM (Simulated)",
    },
    verification: {
      supervisorName: "Priya Nair (Supervisor)",
      verifiedAt: "2026-12-04 10:05",
      checklistConfirmed: true,
      verificationNotes:
        "Verified vibration dropped back near 1.9 mm/s baseline. Keep watch note active in shift handoff.",
    },
  },
  {
    id: "TSK-302",
    incidentId: "INC-2089",
    machineId: "PRESS-01",
    title: "Inspect PRESS-01 valve block B seals & oil cooler",
    instructions:
      "Inspect proportional valve block B O-rings for weeping and clear cooler airflow path.",
    linkedRelatedIncidentIds: [],
    priorityLevel: "Medium",
    assignedTo: "Carlos Vega (Technician)",
    createdBy: "Priya Nair (Supervisor)",
    createdAt: "2026-12-07 06:20",
    status: "Open",
    aiAssistedMatchAccepted: true,
  },
  {
    id: "TSK-299",
    incidentId: "INC-2074",
    machineId: "ROBOT-03",
    title: "Inspect ROBOT-03 wire feeder drive rolls & liner",
    instructions:
      "Replace worn drive roll groove if scored and verify feed tension gauge.",
    linkedRelatedIncidentIds: [],
    priorityLevel: "Low",
    assignedTo: "Carlos Vega (Technician)",
    createdBy: "Priya Nair (Supervisor)",
    createdAt: "2026-12-05 11:45",
    status: "Verified & Closed",
    aiAssistedMatchAccepted: false,
    repairNote: {
      technicianName: "Carlos Vega (Technician)",
      shift: "Shift A (06:00–14:00)",
      loggedAt: "2026-12-05 12:30",
      inspectionFindings: "Drive roll tension slightly below target; spatter buildup in torch liner.",
      rootCause: "Spatter accumulation in wire liner.",
      repairActions: "Replaced liner tip, reset drive roll tension.",
      postRepairSimulatedCheck: "Smooth feed across 12 test welds (Simulated)",
    },
    verification: {
      supervisorName: "Priya Nair (Supervisor)",
      verifiedAt: "2026-12-05 13:05",
      checklistConfirmed: true,
      verificationNotes: "Verified arc stability on weld coupon.",
    },
  },
];

export const INITIAL_TIMELINE_EVENTS: TimelineEvent[] = [
  {
    id: "EVT-101",
    machineId: "CNC-04",
    incidentId: "INC-2041",
    type: "Incident Reported",
    timestamp: "2026-11-28 18:40",
    shift: "Shift B (14:00–22:00)",
    actorName: "Devon Brooks",
    actorRole: "Operator",
    title: "INC-2041 · High-frequency spindle chatter during 4140 steel roughing",
    details:
      "Audible chatter above 7,500 RPM. Simulated spot reading: 4.6 mm/s RMS.",
    badgeText: "Medium · Vibration",
  },
  {
    id: "EVT-102",
    machineId: "CNC-04",
    incidentId: "INC-2041",
    taskId: "TSK-291",
    type: "Task Created",
    timestamp: "2026-11-28 19:15",
    shift: "Shift B (14:00–22:00)",
    actorName: "Priya Nair",
    actorRole: "Supervisor",
    title: "TSK-291 · Inspect CNC-04 toolholder balance & drawbar clamp force",
    details: "Assigned to Carlos Vega for spindle taper & toolholder inspection.",
    badgeText: "Task Created",
  },
  {
    id: "EVT-103",
    machineId: "CNC-04",
    incidentId: "INC-2041",
    taskId: "TSK-291",
    type: "Repair Logged",
    timestamp: "2026-11-28 20:45",
    shift: "Shift B (14:00–22:00)",
    actorName: "Carlos Vega",
    actorRole: "Technician",
    title: "TSK-291 · Cleaned CAT-40 taper & replaced worn T-12 collet nut",
    details:
      "Root cause: Contaminated taper & worn collet. Post-repair check: 1.9 mm/s RMS (Simulated).",
    badgeText: "Repair Logged",
  },
  {
    id: "EVT-104",
    machineId: "CNC-04",
    incidentId: "INC-2041",
    taskId: "TSK-291",
    type: "Verified & Closed",
    timestamp: "2026-11-28 21:20",
    shift: "Shift B (14:00–22:00)",
    actorName: "Priya Nair",
    actorRole: "Supervisor",
    title: "TSK-291 · Verified & Closed by Supervisor",
    details: "Test cut verified clean finish; cleared CNC-04 for Shift C handoff.",
    badgeText: "Verified & Closed",
  },
  {
    id: "EVT-105",
    machineId: "CNC-04",
    incidentId: "INC-2068",
    type: "Incident Reported",
    timestamp: "2026-12-04 03:15",
    shift: "Shift C (22:00–06:00)",
    actorName: "Elena Ortiz",
    actorRole: "Operator",
    title: "INC-2068 · Intermittent table & spindle vibration at 8,500 RPM",
    details:
      "Renewed vibration spikes on housing bracket batch. Simulated spot reading: 5.4 mm/s RMS.",
    badgeText: "High · Vibration",
  },
  {
    id: "EVT-106",
    machineId: "CNC-04",
    incidentId: "INC-2068",
    taskId: "TSK-298",
    type: "Task Created",
    timestamp: "2026-12-04 06:30",
    shift: "Shift A (06:00–14:00)",
    actorName: "Priya Nair",
    actorRole: "Supervisor",
    title: "TSK-298 · Check Y-axis gibs & spindle bearing preload on CNC-04",
    details:
      "Supervisor linked prior vibration history INC-2041 and dispatched morning check.",
    badgeText: "Linked History",
  },
  {
    id: "EVT-107",
    machineId: "CNC-04",
    incidentId: "INC-2068",
    taskId: "TSK-298",
    type: "Repair Logged",
    timestamp: "2026-12-04 09:10",
    shift: "Shift A (06:00–14:00)",
    actorName: "Carlos Vega",
    actorRole: "Technician",
    title: "TSK-298 · Torqued Y-axis gib lock screw & flagged bearing watch",
    details:
      "Post-repair check: 2.1 mm/s RMS (Simulated). Flagged watch note if vibration recurs within 5 shifts.",
    badgeText: "Repair Logged",
  },
  {
    id: "EVT-108",
    machineId: "CNC-04",
    incidentId: "INC-2068",
    taskId: "TSK-298",
    type: "Verified & Closed",
    timestamp: "2026-12-04 10:05",
    shift: "Shift A (06:00–14:00)",
    actorName: "Priya Nair",
    actorRole: "Supervisor",
    title: "TSK-298 · Verified & Closed by Supervisor",
    details: "Vibration returned near baseline; watch note preserved across shifts.",
    badgeText: "Verified & Closed",
  },
  {
    id: "EVT-109",
    machineId: "ROBOT-03",
    incidentId: "INC-2074",
    type: "Incident Reported",
    timestamp: "2026-12-05 11:20",
    shift: "Shift A (06:00–14:00)",
    actorName: "Maya Lin",
    actorRole: "Operator",
    title: "INC-2074 · Wire feeder tension hesitation on weld seam #4",
    details: "Brief arc-fault warning during shift changeover.",
    badgeText: "Low · Alignment",
  },
  {
    id: "EVT-110",
    machineId: "ROBOT-03",
    incidentId: "INC-2074",
    taskId: "TSK-299",
    type: "Verified & Closed",
    timestamp: "2026-12-05 13:05",
    shift: "Shift A (06:00–14:00)",
    actorName: "Priya Nair",
    actorRole: "Supervisor",
    title: "TSK-299 · Liner replaced & arc stability verified",
    details: "Technician replaced liner tip; supervisor verified weld coupon.",
    badgeText: "Verified & Closed",
  },
  {
    id: "EVT-111",
    machineId: "PRESS-01",
    incidentId: "INC-2089",
    type: "Incident Reported",
    timestamp: "2026-12-07 04:50",
    shift: "Shift C (22:00–06:00)",
    actorName: "Samir Patel",
    actorRole: "Operator",
    title: "INC-2089 · Minor hydraulic manifold weep & elevated oil temp",
    details: "Slow fluid weeping near valve block B. Simulated temp: 56 °C.",
    badgeText: "Medium · Leak",
  },
  {
    id: "EVT-112",
    machineId: "PRESS-01",
    incidentId: "INC-2089",
    taskId: "TSK-302",
    type: "Task Created",
    timestamp: "2026-12-07 06:20",
    shift: "Shift A (06:00–14:00)",
    actorName: "Priya Nair",
    actorRole: "Supervisor",
    title: "TSK-302 · Inspect PRESS-01 valve block B seals & oil cooler",
    details: "Queued for morning maintenance technician.",
    badgeText: "Task Created",
  },
];

/**
 * Generates deterministic mock AI suggestions for a newly submitted incident.
 * Clearly marked as simulated suggestions requiring human review.
 */
export function buildMockAISuggestion(
  machineId: string,
  category: ShiftIncident["category"],
  title: string,
  description: string,
  existingIncidents: ShiftIncident[],
  timestamp: string
): MockAISuggestion {
  const candidates = existingIncidents
    .filter((inc) => inc.machineId === machineId)
    .map((inc) => {
      let score = 45;
      const reasons: string[] = [`Same machine (${machineId})`];
      if (inc.category === category) {
        score += 32;
        reasons.push(`Matching category (${category})`);
      }
      const combinedNew = `${title} ${description}`.toLowerCase();
      const combinedOld = `${inc.title} ${inc.description}`.toLowerCase();
      const keywords = [
        "spindle",
        "vibration",
        "rpm",
        "chatter",
        "bearing",
        "leak",
        "temp",
      ];
      const shared = keywords.filter(
        (kw) => combinedNew.includes(kw) && combinedOld.includes(kw)
      );
      if (shared.length > 0) {
        score += Math.min(18, shared.length * 6);
        reasons.push(`Shared terms: ${shared.slice(0, 3).join(", ")}`);
      }
      return {
        incidentId: inc.id,
        matchScorePct: Math.min(96, score),
        rationale: reasons.join(" · "),
      };
    })
    .sort((a, b) => b.matchScorePct - a.matchScorePct)
    .slice(0, 3);

  const checklistByCategory: Record<ShiftIncident["category"], string[]> = {
    Vibration: [
      "Verify spindle runout and CAT-40 / toolholder balance",
      "Check axis gib lock torque and mounting fasteners",
      "Inspect front spindle bearing housing for heat or roughness",
      "Record post-repair vibration RMS (mm/s) across normal RPM range",
    ],
    Thermal: [
      "Inspect coolant/oil flow rate and heat-exchanger airflow",
      "Verify thermal sensor reading against handheld IR spot check",
    ],
    Alignment: [
      "Check mechanical stops, homing switches, and axis backlash",
      "Run test cycle at reduced feed before full production speed",
    ],
    Leak: [
      "Clean fitting area, run 5-minute pressure hold, and locate weep source",
      "Inspect O-rings, hoses, and manifold torque specs",
    ],
    Noise: [
      "Isolate sound source across idle vs. loaded spindle speeds",
      "Inspect belt tension, guards, and bearing play",
    ],
    Electrical: [
      "Perform lockout/tagout before opening drive cabinet",
      "Inspect terminal tightness, fault codes, and cable strain relief",
    ],
  };

  const summarySuggestion =
    candidates.length > 0
      ? `Found ${candidates.length} prior ${machineId} log(s) with overlapping ${category.toLowerCase()} symptoms (${candidates
          .map((c) => c.incidentId)
          .join(", ")}). Pattern may indicate a recurring root cause rather than a one-off shift event.`
      : `No prior matching ${category.toLowerCase()} incidents found on ${machineId}. Standard inspection checklist suggested.`;

  return {
    generatedAt: timestamp,
    disclaimer:
      "Mock AI Suggestion — Requires Human Review. Generated locally from simulated shift records; does not predict machine failures.",
    summarySuggestion,
    suggestedChecklist: checklistByCategory[category],
    relatedIncidents: candidates,
    reviewedBySupervisor: false,
  };
}
