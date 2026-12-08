import React from "react";
import {
  IncidentSeverity,
  IncidentStatus,
  MachineStatus,
  PriorityScoreBreakdown,
  TaskStatus,
  TimelineEventType,
} from "@/types/factory";

export function MachineStatusBadge({ status }: { status: MachineStatus }) {
  const styles: Record<MachineStatus, string> = {
    Operational: "bg-emerald-100 text-emerald-800",
    "Attention Needed": "bg-amber-100 text-amber-800",
    "Under Maintenance": "bg-blue-100 text-blue-800",
  };
  const dot: Record<MachineStatus, string> = {
    Operational: "bg-emerald-600",
    "Attention Needed": "bg-amber-600",
    "Under Maintenance": "bg-blue-600",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${styles[status]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot[status]}`} />
      {status}
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: IncidentSeverity }) {
  const styles: Record<IncidentSeverity, string> = {
    Low: "bg-slate-100 text-slate-700",
    Medium: "bg-amber-100 text-amber-800",
    High: "bg-amber-100 text-amber-900",
    Critical: "bg-red-100 text-red-800",
  };
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${styles[severity]}`}>{severity}</span>;
}

export function TaskOrIncidentStatusBadge({ status }: { status: TaskStatus | IncidentStatus }) {
  const styles: Record<string, string> = {
    Open: "bg-amber-100 text-amber-800",
    "Task Assigned": "bg-blue-100 text-blue-800",
    "In Progress": "bg-blue-100 text-blue-800",
    "In Repair": "bg-blue-100 text-blue-800",
    "Pending Verification": "bg-amber-100 text-amber-800",
    "Verified & Closed": "bg-emerald-100 text-emerald-800",
  };
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${styles[status] ?? "bg-slate-100 text-slate-700"}`}>{status}</span>;
}

export function PriorityTierBadge({ breakdown }: { breakdown: PriorityScoreBreakdown }) {
  const styles: Record<PriorityScoreBreakdown["tier"], string> = {
    Low: "bg-emerald-100 text-emerald-800",
    Elevated: "bg-amber-100 text-amber-800",
    High: "bg-amber-100 text-amber-900",
    Urgent: "bg-red-100 text-red-800",
  };
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${styles[breakdown.tier]}`}>{breakdown.totalScore}/100 · {breakdown.tier}</span>;
}

export function TimelineEventBadge({ type }: { type: TimelineEventType }) {
  const styles: Record<TimelineEventType, string> = {
    "Incident Reported": "bg-amber-100 text-amber-800",
    "Task Created": "bg-blue-100 text-blue-800",
    "Repair Logged": "bg-blue-100 text-blue-800",
    "Verified & Closed": "bg-emerald-100 text-emerald-800",
  };
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${styles[type]}`}>{type}</span>;
}
