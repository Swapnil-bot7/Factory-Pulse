"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useFactoryPulse } from "@/context/FactoryPulseContext";
import { computePrototypePriorityScore } from "@/lib/priority";
import {
  MachineStatusBadge,
  SeverityBadge,
  SimulatedBadge,
  TaskOrIncidentStatusBadge,
  TimelineEventBadge,
} from "@/components/StatusBadges";
import { PriorityScoreCard } from "@/components/PriorityScoreCard";
import { SparkleIcon } from "@/components/Icons";

export default function MachineDetailsPage() {
  const params = useParams<{ id: string }>();
  const machineId = decodeURIComponent(params.id);
  const {
    machines,
    incidents,
    tasks,
    timelineEvents,
    markHistoryReviewed,
    setRole,
  } = useFactoryPulse();

  const [orderAsc, setOrderAsc] = useState(true);

  const machine = machines.find((m) => m.id === machineId);

  useEffect(() => {
    if (machineId === "CNC-04") {
      markHistoryReviewed();
    }
  }, [machineId, markHistoryReviewed]);

  const machineIncidents = useMemo(
    () => incidents.filter((i) => i.machineId === machineId),
    [incidents, machineId]
  );

  const machineTasks = useMemo(
    () => tasks.filter((t) => t.machineId === machineId),
    [tasks, machineId]
  );

  const machineTimeline = useMemo(() => {
    const list = timelineEvents.filter((e) => e.machineId === machineId);
    return orderAsc ? list : [...list].reverse();
  }, [timelineEvents, machineId, orderAsc]);

  if (!machine) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-8 text-center">
        <h1 className="text-lg font-bold text-slate-900">
          Machine &ldquo;{machineId}&rdquo; not found
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Return to the simulated fleet list to select an available machine.
        </p>
        <Link
          href="/machines"
          className="mt-4 inline-block rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
        >
          Back to Machines
        </Link>
      </div>
    );
  }

  const breakdown = computePrototypePriorityScore(machine, incidents, tasks);
  const latestOpenWithSuggestion = machineIncidents.find(
    (i) => i.status !== "Verified & Closed" && i.mockSuggestion
  );

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/machines"
            className="text-xs font-semibold text-sky-700 hover:underline"
          >
            ← All Machines
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <h1 className="font-mono text-2xl font-bold tracking-tight text-slate-900">
              {machine.id}
            </h1>
            <MachineStatusBadge status={machine.status} />
            <SimulatedBadge label="Simulated Asset" />
          </div>
          <p className="mt-1 text-sm font-medium text-slate-700">
            {machine.name} · {machine.model} · {machine.bay} ({machine.line})
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/report?machine=${machine.id}`}
            onClick={() => setRole("Operator")}
            className="rounded-md bg-amber-500 px-3.5 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400"
          >
            + Report Issue on {machine.id}
          </Link>
          <Link
            href="/tasks"
            onClick={() => setRole("Supervisor")}
            className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            Open Task Queue
          </Link>
        </div>
      </div>

      {/* Top Grid: Simulated Readings + Priority Breakdown */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-800">
              Simulated Machine Readings
            </h2>
            <SimulatedBadge label="Simulated" />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {machine.simulatedReadings.lastUpdatedLabel} · Baseline vibration:{" "}
            <span className="font-mono font-semibold">
              {machine.baselineVibrationMmS} mm/s
            </span>
          </p>

          <div className="mt-4 grid grid-cols-3 gap-3">
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3 text-center">
              <p className="text-xs text-slate-500">Vibration</p>
              <p className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900">
                {machine.simulatedReadings.vibrationMmS}
              </p>
              <p className="text-[11px] text-slate-500">mm/s RMS</p>
            </div>
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3 text-center">
              <p className="text-xs text-slate-500">Spindle / Oil</p>
              <p className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900">
                {machine.simulatedReadings.temperatureC} °C
              </p>
              <p className="text-[11px] text-slate-500">Simulated</p>
            </div>
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3 text-center">
              <p className="text-xs text-slate-500">Load</p>
              <p className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900">
                {machine.simulatedReadings.spindleLoadPct}%
              </p>
              <p className="text-[11px] text-slate-500">Simulated</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <PriorityScoreCard breakdown={breakdown} />
        </div>
      </div>

      {/* Mock AI Suggestion Panel (Only when an open incident has suggestions) */}
      {latestOpenWithSuggestion?.mockSuggestion && (
        <section className="rounded-lg border-2 border-amber-300 bg-amber-50/70 p-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <SparkleIcon className="h-4 w-4 text-amber-700" />
              <h2 className="text-sm font-bold text-slate-900">
                Mock AI Suggestion for {latestOpenWithSuggestion.id} — Requires
                Human Review
              </h2>
            </div>
            <span className="rounded border border-amber-400 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-900">
              {latestOpenWithSuggestion.mockSuggestion.reviewedBySupervisor
                ? "Reviewed by Supervisor"
                : "Pending Supervisor Review"}
            </span>
          </div>

          <p className="mt-1 text-xs font-medium text-amber-900">
            {latestOpenWithSuggestion.mockSuggestion.disclaimer}
          </p>

          <p className="mt-3 rounded border border-amber-200 bg-white p-3 text-sm text-slate-800">
            {latestOpenWithSuggestion.mockSuggestion.summarySuggestion}
          </p>

          {latestOpenWithSuggestion.mockSuggestion.relatedIncidents.length >
            0 && (
            <div className="mt-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                Suggested Related Historical Incidents (Verify Before Linking):
              </p>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {latestOpenWithSuggestion.mockSuggestion.relatedIncidents.map(
                  (match) => {
                    const matchedInc = incidents.find(
                      (x) => x.id === match.incidentId
                    );
                    return (
                      <div
                        key={match.incidentId}
                        className="rounded-md border border-amber-200 bg-white p-3 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-slate-900">
                            {match.incidentId}
                          </span>
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-amber-900">
                            {match.matchScorePct}% mock match
                          </span>
                        </div>
                        {matchedInc && (
                          <p className="mt-1 font-semibold text-slate-800">
                            {matchedInc.title}
                          </p>
                        )}
                        <p className="mt-1 text-slate-600">{match.rationale}</p>
                      </div>
                    );
                  }
                )}
              </div>
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-amber-200 pt-3">
            <span className="text-xs text-slate-700">
              Supervisor can review these matches and convert{" "}
              <span className="font-mono font-semibold">
                {latestOpenWithSuggestion.id}
              </span>{" "}
              into a maintenance task.
            </span>
            <Link
              href="/tasks"
              onClick={() => setRole("Supervisor")}
              className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Review & Create Task as Supervisor →
            </Link>
          </div>
        </section>
      )}

      {/* Incidents & Chronological Machine Timeline */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Incidents List for this Machine */}
        <section className="space-y-3 lg:col-span-5">
          <h2 className="text-base font-bold text-slate-900">
            Incident Log ({machineIncidents.length})
          </h2>
          {machineIncidents.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
              No simulated incidents logged for {machine.id}.
            </div>
          ) : (
            <div className="space-y-3">
              {machineIncidents.map((inc) => (
                <div
                  key={inc.id}
                  className="rounded-lg border border-slate-200 bg-white p-4 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-slate-900">
                      {inc.id}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <SeverityBadge severity={inc.severity} />
                      <TaskOrIncidentStatusBadge status={inc.status} />
                    </div>
                  </div>
                  <h3 className="mt-1.5 text-sm font-semibold text-slate-900">
                    {inc.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {inc.description}
                  </p>
                  <p className="mt-1.5 rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-600">
                    <strong className="text-slate-700">Original report:</strong>{" "}
                    {inc.originalReportText}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                    <span>
                      {inc.shift} · {inc.reportedBy}
                    </span>
                    <span className="font-mono">{inc.reportedAt}</span>
                  </div>
                  {inc.simulatedSpotReading && (
                    <p className="mt-1 font-mono text-[11px] text-amber-800">
                      Spot reading: {inc.simulatedSpotReading}
                    </p>
                  )}
                  {inc.linkedTaskId && (
                    <p className="mt-1 text-[11px] text-sky-800">
                      Linked Task:{" "}
                      <Link
                        href="/tasks"
                        className="font-mono font-semibold underline"
                      >
                        {inc.linkedTaskId}
                      </Link>
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {machineTasks.length > 0 && (
            <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-xs">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                Linked Maintenance Tasks ({machineTasks.length})
              </h3>
              <ul className="mt-2 space-y-2 text-xs">
                {machineTasks.map((t) => (
                  <li
                    key={t.id}
                    className="flex items-center justify-between gap-2 rounded border border-slate-100 bg-slate-50 px-2.5 py-2"
                  >
                    <div className="min-w-0">
                      <span className="font-mono font-bold text-slate-900">
                        {t.id}
                      </span>{" "}
                      <span className="text-slate-700">{t.title}</span>
                    </div>
                    <TaskOrIncidentStatusBadge status={t.status} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Chronological Machine Timeline */}
        <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-xs lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Machine Chronological Timeline
              </h2>
              <p className="text-xs text-slate-500">
                Preserves shift report, task creation, repair notes, and
                supervisor verification in order.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOrderAsc((prev) => !prev)}
              className="rounded border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Order: {orderAsc ? "Oldest → Newest" : "Newest → Oldest"}
            </button>
          </div>

          {machineTimeline.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No timeline events recorded for {machine.id} yet.
            </p>
          ) : (
            <ol className="mt-4 space-y-4 border-l-2 border-slate-200 pl-4">
              {machineTimeline.map((evt, idx) => (
                <li key={evt.id} className="relative">
                  <span
                    className={`absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white ${
                      evt.type === "Verified & Closed"
                        ? "bg-emerald-500"
                        : evt.type === "Repair Logged"
                        ? "bg-purple-500"
                        : evt.type === "Task Created"
                        ? "bg-sky-500"
                        : "bg-amber-500"
                    }`}
                  />
                  <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold text-slate-500">
                          #{orderAsc ? idx + 1 : machineTimeline.length - idx}
                        </span>
                        <TimelineEventBadge type={evt.type} />
                      </div>
                      <span className="font-mono text-xs text-slate-500">
                        {evt.timestamp}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-semibold text-slate-900">
                      {evt.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-700">
                      {evt.details}
                    </p>
                    <p className="mt-2 text-[11px] text-slate-500">
                      {evt.actorName} ({evt.actorRole}) · {evt.shift}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
