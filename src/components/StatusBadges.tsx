import React from "react";
import {
  IncidentSeverity,
  IncidentStatus,
  MachineStatus,
  PriorityScoreBreakdown,
  TaskStatus,
  TimelineEventType,
} from "@/types/factory";

export function SimulatedBadge({ label = "Simulated Data" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded border border-slate-300 bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-600">
      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
      {label}
    </span>
  );
}

export function MachineStatusBadge({ status }: { status: MachineStatus }) {
  const styles: Record<MachineStatus, string> = {
    Operational: "border-emerald-200 bg-emerald-50 text-emerald-800",
    "Attention Needed": "border-amber-300 bg-amber-50 text-amber-900",
    "Under Maintenance": "border-sky-300 bg-sky-50 text-sky-900",
  };
  const dot: Record<MachineStatus, string> = {
    Operational: "bg-emerald-500",
    "Attention Needed": "bg-amber-500",
    "Under Maintenance": "bg-sky-500",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold ${styles[status]}`}
    >
      <span className={`h-2 w-2 rounded-full ${dot[status]}`} />
      {status}
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: IncidentSeverity }) {
  const styles: Record<IncidentSeverity, string> = {
    Low: "border-slate-300 bg-slate-100 text-slate-700",
    Medium: "border-amber-300 bg-amber-50 text-amber-800",
    High: "border-orange-300 bg-orange-50 text-orange-900",
    Critical: "border-red-300 bg-red-50 text-red-900",
  };
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-semibold ${styles[severity]}`}
    >
      {severity}
    </span>
  );
}

export function TaskOrIncidentStatusBadge({
  status,
}: {
  status: TaskStatus | IncidentStatus;
}) {
  const styles: Record<string, string> = {
    Open: "border-amber-300 bg-amber-50 text-amber-900",
    "Task Assigned": "border-sky-300 bg-sky-50 text-sky-900",
    "In Progress": "border-sky-300 bg-sky-50 text-sky-900",
    "In Repair": "border-sky-300 bg-sky-50 text-sky-900",
    "Pending Verification": "border-purple-300 bg-purple-50 text-purple-900",
    "Verified & Closed": "border-emerald-300 bg-emerald-50 text-emerald-900",
  };
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-semibold ${
        styles[status] ?? "border-slate-300 bg-slate-100 text-slate-700"
      }`}
    >
      {status}
    </span>
  );
}

export function PriorityTierBadge({
  breakdown,
}: {
  breakdown: PriorityScoreBreakdown;
}) {
  const styles: Record<PriorityScoreBreakdown["tier"], string> = {
    Low: "border-slate-300 bg-slate-100 text-slate-700",
    Elevated: "border-amber-300 bg-amber-50 text-amber-900",
    High: "border-orange-300 bg-orange-50 text-orange-900",
    Urgent: "border-red-300 bg-red-50 text-red-900",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-xs font-semibold ${styles[breakdown.tier]}`}
    >
      {breakdown.totalScore}/100 · {breakdown.tier}
    </span>
  );
}

export function TimelineEventBadge({ type }: { type: TimelineEventType }) {
  const styles: Record<TimelineEventType, string> = {
    "Incident Reported": "border-amber-300 bg-amber-50 text-amber-900",
    "Task Created": "border-sky-300 bg-sky-50 text-sky-900",
    "Repair Logged": "border-purple-300 bg-purple-50 text-purple-900",
    "Verified & Closed": "border-emerald-300 bg-emerald-50 text-emerald-900",
  };
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-semibold ${styles[type]}`}
    >
      {type}
    </span>
  );
}
