"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useFactoryPulse } from "@/context/FactoryPulseContext";
import {
  SeverityBadge,
  TaskOrIncidentStatusBadge,
} from "@/components/StatusBadges";
import { SparkleIcon } from "@/components/Icons";
import { IncidentSeverity, MaintenanceTask, ShiftIncident, TaskStatus } from "@/types/factory";

function SupervisorCreateTaskCard({ incident }: { incident: ShiftIncident }) {
  const { role, setRole, incidents, createMaintenanceTask, isSaving, dataSourceMode } =
    useFactoryPulse();
  const suggestedMatches = incident.mockSuggestion?.relatedIncidents ?? [];

  const [title, setTitle] = useState(
    `Inspect ${incident.machineId}: ${incident.title}`
  );
  const [instructions, setInstructions] = useState(
    incident.mockSuggestion?.suggestedChecklist.join("; ") ||
      `Inspect ${incident.machineId} for ${incident.category.toLowerCase()} issue and record findings.`
  );
  const [priorityLevel, setPriorityLevel] = useState<IncidentSeverity>(
    incident.severity
  );
  const [assignedTo, setAssignedTo] = useState("Carlos Vega (Technician)");
  const [selectedRelatedIds, setSelectedRelatedIds] = useState<string[]>(
    suggestedMatches.map((m) => m.incidentId)
  );

  const toggleRelated = (id: string) => {
    setSelectedRelatedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await createMaintenanceTask({
      incidentId: incident.id,
      title: title.trim(),
      instructions: instructions.trim(),
      priorityLevel,
      assignedTo,
      linkedRelatedIncidentIds: selectedRelatedIds,
      aiAssistedMatchAccepted: selectedRelatedIds.length > 0,
    });
  };

  return (
    <div className="rounded-lg border border-amber-300 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-medium text-slate-900">
              {incident.id}
            </span>
            <Link
              href={`/machines/${incident.machineId}`}
              className="rounded bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-white"
            >
              {incident.machineId}
            </Link>
            <SeverityBadge severity={incident.severity} />
            <TaskOrIncidentStatusBadge status={incident.status} />
          </div>
          <h3 className="mt-1.5 text-sm font-bold text-slate-900">
            {incident.title}
          </h3>
          <p className="mt-0.5 text-xs text-slate-600">
            {incident.description}
          </p>
          <p className="mt-1 rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-600">
            <strong className="text-slate-700">Original report:</strong>{" "}
            {incident.originalReportText}
          </p>
        </div>
      </div>

      {/* Mock AI Suggestion Review Section */}
      {incident.mockSuggestion && (
        <div className="mt-3 rounded-md border border-amber-300 bg-amber-50/70 p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-bold text-amber-950">
              <SparkleIcon className="h-4 w-4 text-amber-700" />
              Mock AI Suggestion — Requires Human Review
            </span>
            <span className="text-[11px] text-amber-900">
              Unverified suggestion
            </span>
          </div>
          <p className="mt-1 text-slate-700">
            {incident.mockSuggestion.summarySuggestion}
          </p>

          {suggestedMatches.length > 0 && (
            <div className="mt-2.5 space-y-1.5">
              <p className="font-semibold text-slate-800">
                Select related incidents to link to this maintenance task:
              </p>
              {suggestedMatches.map((match) => {
                const refInc = incidents.find((i) => i.id === match.incidentId);
                const checked = selectedRelatedIds.includes(match.incidentId);
                return (
                  <label
                    key={match.incidentId}
                    className="flex cursor-pointer items-start gap-2 rounded border border-amber-200 bg-white p-2"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleRelated(match.incidentId)}
                      className="mt-0.5 h-4 w-4 accent-slate-900"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="font-mono font-bold text-slate-900">
                          {match.incidentId}
                          {refInc ? ` · ${refInc.title}` : ""}
                        </span>
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-900">
                          {match.matchScorePct}% mock match
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600">
                        {match.rationale}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Task Creation Form */}
      <form onSubmit={handleCreate} className="mt-4 space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">
              Maintenance Task Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Priority
            </label>
            <select
              value={priorityLevel}
              onChange={(e) =>
                setPriorityLevel(e.target.value as IncidentSeverity)
              }
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">
              Inspection Instructions
            </label>
            <textarea
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-amber-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Assign Technician
            </label>
            <input
              type="text"
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          {role === "Supervisor" ? (
            <span className="text-xs text-emerald-700 font-medium">
              Signed in as Supervisor · Ready to dispatch task
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-2 text-xs text-amber-800">
              <span>Only Supervisors can create tasks (currently {role}).</span>
              {dataSourceMode === "demo" && (
                <button
                  type="button"
                  onClick={() => setRole("Supervisor")}
                  className="rounded border border-amber-400 bg-amber-50 px-2 py-1 font-semibold text-amber-950 hover:bg-amber-100"
                >
                  Switch to Supervisor
                </button>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={role !== "Supervisor" || isSaving}
            className={`rounded-md px-4 py-2 text-xs font-bold ${
              role === "Supervisor" && !isSaving
                ? "bg-slate-900 text-white hover:bg-slate-800"
                : "cursor-not-allowed bg-slate-200 text-slate-500"
            }`}
          >
            {isSaving ? "Saving..." : "Create Maintenance Task"}
          </button>
        </div>
      </form>
    </div>
  );
}

function MaintenanceTaskCard({ task }: { task: MaintenanceTask }) {
  const {
    role,
    setRole,
    startTask,
    logRepairNotes,
    verifyAndCloseTask,
    isSaving,
    dataSourceMode,
  } = useFactoryPulse();

  const [findings, setFindings] = useState("");
  const [rootCause, setRootCause] = useState("");
  const [repairActions, setRepairActions] = useState("");
  const [postCheck, setPostCheck] = useState("");
  const [repairError, setRepairError] = useState("");

  const [verificationNotes, setVerificationNotes] = useState("");
  const [checklistConfirmed, setChecklistConfirmed] = useState(true);
  const [verifyError, setVerifyError] = useState("");

  const handleQuickFillRepair = () => {
    setFindings(
      `Inspected ${task.machineId} spindle taper, bearing housing, and axis gibs; confirmed elevated play at 8,200 RPM.`
    );
    setRootCause(
      "Worn spindle front bearing spacer & loosened drawbar retention nut following repeated thermal cycles."
    );
    setRepairActions(
      "Replaced spacer shim, re-torqued drawbar retention assembly to spec, balanced toolholder, and ran 10-minute spindle break-in."
    );
    setPostCheck("1.8 mm/s RMS across 4,000–10,000 RPM sweep (Simulated)");
    setRepairError("");
  };

  const handleSubmitRepair = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!findings.trim() || !rootCause.trim() || !repairActions.trim()) {
      setRepairError(
        "Please complete inspection findings, root cause, and repair actions."
      );
      return;
    }
    setRepairError("");
    await logRepairNotes({
      taskId: task.id,
      inspectionFindings: findings.trim(),
      rootCause: rootCause.trim(),
      repairActions: repairActions.trim(),
      postRepairSimulatedCheck:
        postCheck.trim() || "Within normal baseline (Simulated)",
    });
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verificationNotes.trim()) {
      setVerifyError("Please enter supervisor verification notes.");
      return;
    }
    setVerifyError("");
    await verifyAndCloseTask({
      taskId: task.id,
      verificationNotes: verificationNotes.trim(),
      checklistConfirmed,
    });
  };

  return (
    <details open={task.status !== "Verified & Closed"} className="group rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
      <summary className="cursor-pointer list-none border-b border-slate-100 pb-3 [&::-webkit-details-marker]:hidden">
        {task.status === "Verified & Closed" ? (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-xs font-medium text-slate-500">{task.id} · {task.machineId}</p>
              <p className="mt-1 truncate text-sm font-semibold text-slate-900">{task.title}</p>
              {task.verification && <p className="mt-1 text-xs text-slate-600">Closed by {task.verification.supervisorName} · {task.verification.verifiedAt}</p>}
            </div>
            <span aria-hidden="true" className="mt-1 text-slate-500 transition-transform group-open:rotate-180">⌄</span>
          </div>
        ) : (
          <div className="flex items-center justify-end gap-2 text-xs font-medium text-slate-500">
            <span>Task details</span><span aria-hidden="true" className="transition-transform group-open:rotate-180">⌄</span>
          </div>
        )}
      </summary>
      <div className="pt-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-medium text-slate-900">
              {task.id}
            </span>
            <Link
              href={`/machines/${task.machineId}`}
              className="rounded bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-white hover:bg-slate-700"
            >
              {task.machineId}
            </Link>
            <SeverityBadge severity={task.priorityLevel} />
            <TaskOrIncidentStatusBadge status={task.status} />
          </div>
          <h3 className="mt-1.5 text-base font-bold text-slate-900">
            {task.title}
          </h3>
          <p className="mt-1 text-xs text-slate-600">{task.instructions}</p>
        </div>

        <div className="text-right text-xs text-slate-500">
          <p>
            Assigned: <strong className="text-slate-800">{task.assignedTo}</strong>
          </p>
          <p className="text-[11px]">{task.createdAt}</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
        <span>
          Source Incident:{" "}
          <strong className="text-slate-800">{task.incidentId}</strong>
        </span>
        {task.linkedRelatedIncidentIds.length > 0 && (
          <span className="rounded border border-sky-200 bg-sky-50 px-2 py-0.5 text-sky-900">
            Linked History:{" "}
            <strong className="font-mono">
              {task.linkedRelatedIncidentIds.join(", ")}
            </strong>
          </span>
        )}
      </div>

      {/* Technician Action Form */}
      {(task.status === "Open" || task.status === "In Progress") && (
        <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-bold normal-case text-slate-800">
              Technician Inspection & Repair Log
            </h4>
            <div className="flex flex-wrap items-center gap-2">
              {task.status === "Open" && role === "Technician" && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => void startTask(task.id)}
                  className="rounded border border-sky-400 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-900 hover:bg-sky-100 disabled:opacity-50"
                >
                  Mark In Progress
                </button>
              )}
              <button
                type="button"
                onClick={handleQuickFillRepair}
                className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Quick Fill Repair Notes
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmitRepair} className="mt-3 space-y-2.5">
            {repairError && (
              <p className="rounded border border-red-300 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-800">
                {repairError}
              </p>
            )}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Inspection Findings
                </label>
                <textarea
                  rows={2}
                  value={findings}
                  onChange={(e) => setFindings(e.target.value)}
                  placeholder="What did physical inspection show?"
                  className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Observed Root Cause
                </label>
                <textarea
                  rows={2}
                  value={rootCause}
                  onChange={(e) => setRootCause(e.target.value)}
                  placeholder="Underlying mechanical/electrical cause..."
                  className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Repair Actions Taken
                </label>
                <input
                  type="text"
                  value={repairActions}
                  onChange={(e) => setRepairActions(e.target.value)}
                  placeholder="Parts adjusted/replaced, torque check..."
                  className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Post-Repair Check (Simulated)
                </label>
                <input
                  type="text"
                  value={postCheck}
                  onChange={(e) => setPostCheck(e.target.value)}
                  placeholder="e.g. 1.8 mm/s RMS (Simulated)"
                  className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {role === "Technician" ? (
                <span className="text-xs font-medium text-emerald-700">
                  Signed in as Technician · Ready to log repair
                </span>
              ) : (
                <div className="flex flex-wrap items-center gap-2 text-xs text-amber-800">
                  <span>
                    {dataSourceMode === "demo"
                      ? "Switch to Technician to submit repair notes."
                      : `Signed in as ${role}. Only Technicians can submit repair notes.`}
                  </span>
                  {dataSourceMode === "demo" && (
                    <button
                      type="button"
                      onClick={() => setRole("Technician")}
                      className="rounded border border-amber-400 bg-amber-50 px-2 py-1 font-semibold text-amber-950 hover:bg-amber-100"
                    >
                      Switch to Technician
                    </button>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={role !== "Technician" || isSaving}
                className={`rounded-md px-3.5 py-1.5 text-xs font-bold ${
                  role === "Technician" && !isSaving
                    ? "bg-slate-900 text-white hover:bg-slate-800"
                    : "cursor-not-allowed bg-slate-200 text-slate-500"
                }`}
              >
                {isSaving ? "Saving..." : "Submit Repair for Verification"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Logged Repair Summary */}
      {task.repairNote && (
        <div className="mt-4 rounded-md border border-purple-200 bg-purple-50/50 p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <span className="font-bold normal-case text-purple-900">
              Technician Repair Note · {task.repairNote.technicianName}
            </span>
            <span className="text-[11px] text-slate-500">
              {task.repairNote.loggedAt}
            </span>
          </div>
          <dl className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            <div>
              <dt className="font-semibold text-slate-700">Findings:</dt>
              <dd className="text-slate-700">{task.repairNote.inspectionFindings}</dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-700">Root Cause:</dt>
              <dd className="text-slate-700">{task.repairNote.rootCause}</dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-700">Repair Actions:</dt>
              <dd className="text-slate-700">{task.repairNote.repairActions}</dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-700">
                Post-Repair Check (Simulated):
              </dt>
              <dd className="text-slate-800">
                {task.repairNote.postRepairSimulatedCheck}
              </dd>
            </div>
          </dl>
        </div>
      )}

      {/* Supervisor Verification Form */}
      {task.status === "Pending Verification" && (
        <form
          onSubmit={handleVerifySubmit}
          className="mt-3 rounded-md border-2 border-emerald-300 bg-emerald-50/60 p-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-bold normal-case text-emerald-950">
              Supervisor Verification & Closure
            </h4>
            <button
              type="button"
              onClick={() =>
                setVerificationNotes(
                  `Verified ${task.machineId} test run within baseline tolerances. Cleared for production shift handoff.`
                )
              }
              className="rounded border border-emerald-300 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
            >
              Quick Fill Verification Note
            </button>
          </div>

          {verifyError && (
            <p className="mt-2 rounded border border-red-300 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-800">
              {verifyError}
            </p>
          )}

          <label className="mt-2.5 flex items-center gap-2 text-xs font-medium text-slate-800">
            <input
              type="checkbox"
              checked={checklistConfirmed}
              onChange={(e) => setChecklistConfirmed(e.target.checked)}
              className="h-4 w-4 accent-emerald-700"
            />
            Confirmed repair quality, safety guards, and shift handoff readiness
          </label>

          <textarea
            rows={2}
            value={verificationNotes}
            onChange={(e) => setVerificationNotes(e.target.value)}
            placeholder="Enter supervisor verification sign-off notes..."
            className="mt-2 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
          />

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            {role === "Supervisor" ? (
              <span className="text-xs font-medium text-emerald-800">
                Signed in as Supervisor · Ready to verify & close
              </span>
            ) : (
              <div className="flex flex-wrap items-center gap-2 text-xs text-amber-800">
                <span>
                  {dataSourceMode === "demo"
                    ? "Switch to Supervisor to verify & close task."
                    : `Signed in as ${role}. Only Supervisors can verify & close tasks.`}
                </span>
                {dataSourceMode === "demo" && (
                  <button
                    type="button"
                    onClick={() => setRole("Supervisor")}
                    className="rounded border border-amber-400 bg-amber-50 px-2 py-1 font-semibold text-amber-950 hover:bg-amber-100"
                  >
                    Switch to Supervisor
                  </button>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={role !== "Supervisor" || isSaving}
              className={`rounded-md px-4 py-1.5 text-xs font-bold ${
                role === "Supervisor" && !isSaving
                  ? "bg-emerald-700 text-white hover:bg-emerald-600"
                  : "cursor-not-allowed bg-slate-200 text-slate-500"
              }`}
            >
              {isSaving ? "Saving..." : "Verify & Close Task"}
            </button>
          </div>
        </form>
      )}

      {/* Closed Verification Badge */}
      {task.verification && (
        <div className="mt-3 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <span className="font-bold text-emerald-900">
              Verified & Closed by {task.verification.supervisorName}
            </span>
            <span className="text-[11px] text-emerald-800">
              {task.verification.verifiedAt}
            </span>
          </div>
          <p className="mt-1 text-slate-700">
            {task.verification.verificationNotes}
          </p>
        </div>
      )}
      </div>
    </details>
  );
}

export default function MaintenanceTasksPage() {
  const { incidents, tasks } = useFactoryPulse();
  const [statusFilter, setStatusFilter] = useState<"ALL" | TaskStatus>("ALL");

  const unassignedOpenIncidents = incidents.filter(
    (i) => i.status === "Open" && !i.linkedTaskId
  );

  const filteredTasks = tasks.filter((t) =>
    statusFilter === "ALL" ? true : t.status === statusFilter
  );
  const countForStatus = (status: TaskStatus) =>
    tasks.filter((task) => task.status === status).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Maintenance Task Workspace
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Review mock AI incident matches as Supervisor, log inspection &
            repair notes as Technician, and verify closure.
          </p>
        </div>

        <Link
          href="/report"
          className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          + Report New Shift Issue
        </Link>
      </div>

      {/* Section 1: Open Incidents Awaiting Supervisor Triage */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            Open Shift Incidents Awaiting Task Creation (
            {unassignedOpenIncidents.length})
          </h2>
        </div>

        {unassignedOpenIncidents.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white p-5 text-center text-xs text-slate-500">
            No unassigned shift incidents. Submit a new report (for example,
            unusual vibration on CNC-04) to review mock suggestions and create a
            maintenance task.
          </div>
        ) : (
          <div className="space-y-4">
            {unassignedOpenIncidents.map((inc) => (
              <SupervisorCreateTaskCard key={inc.id} incident={inc} />
            ))}
          </div>
        )}
      </section>

      {/* Section 2: Maintenance Tasks Queue */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">
            Maintenance Tasks ({filteredTasks.length})
          </h2>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                "ALL",
                "Open",
                "In Progress",
                "Pending Verification",
                "Verified & Closed",
              ] as const
            ).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${
                  statusFilter === st
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {st === "ALL" ? `All ${tasks.length}` : `${st} ${countForStatus(st)}`}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {filteredTasks.map((task) => (
            <MaintenanceTaskCard key={task.id} task={task} />
          ))}
        </div>
      </section>
    </div>
  );
}
