"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useFactoryPulse } from "@/context/FactoryPulseContext";
import { computePrototypePriorityScore } from "@/lib/priority";
import {
  MachineStatusBadge,
  SeverityBadge,
  TaskOrIncidentStatusBadge,
  TimelineEventBadge,
} from "@/components/StatusBadges";
import { PriorityScoreCard } from "@/components/PriorityScoreCard";
import { ReportIcon, WrenchIcon } from "@/components/Icons";

export default function OverviewDashboardPage() {
  const { role, machines, incidents, tasks, timelineEvents } =
    useFactoryPulse();
  const [expandedMachineId, setExpandedMachineId] = useState<string | null>(null);

  const openIncidents = incidents.filter(
    (i) => i.status !== "Verified & Closed"
  );
  const activeTasks = tasks.filter((t) => t.status !== "Verified & Closed");
  const pendingVerificationCount = tasks.filter(
    (t) => t.status === "Pending Verification"
  ).length;
  const attentionMachines = machines.filter((m) => m.status !== "Operational");

  const rankedMachines = useMemo(() => {
    return machines
      .map((machine) => ({
        machine,
        breakdown: computePrototypePriorityScore(machine, incidents, tasks),
        openCount: incidents.filter(
          (i) => i.machineId === machine.id && i.status !== "Verified & Closed"
        ).length,
      }))
      .sort((a, b) => b.breakdown.totalScore - a.breakdown.totalScore);
  }, [machines, incidents, tasks]);

  const recentEvents = [...timelineEvents].slice(-5).reverse();

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Shift Operations Overview
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Shift status, machine priorities, and recent handoff activity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/report"
            className="inline-flex items-center gap-1.5 rounded-md bg-orange-500 px-3.5 py-2 text-sm font-semibold text-slate-950 shadow-sm hover:bg-orange-600"
          >
            <ReportIcon className="h-4 w-4" />
            Report Shift Issue
          </Link>
          <Link
            href="/tasks"
            className="inline-flex items-center gap-1.5 px-2 py-2 text-sm font-medium text-slate-700 hover:text-slate-900"
          >
            <WrenchIcon className="h-4 w-4" />
            Maintenance Tasks
          </Link>
        </div>
      </div>

      {/* Role Context Banner */}
      <p className="text-xs text-slate-500">
        Workspace for <span className="font-semibold text-slate-700">{role}</span>
      </p>

      {/* KPI Grid */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl bg-white shadow-sm p-4 shadow-sm">
          <p className="text-sm font-medium text-slate-600">
            Open Incidents
          </p>
          <p className="mt-2 text-3xl font-semibold tabular-nums text-slate-900">
            {openIncidents.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Simulated across 3 shifts
          </p>
        </div>

        <div className="rounded-xl bg-white shadow-sm p-4 shadow-sm">
          <p className="text-sm font-medium text-slate-600">
            Active Maint. Tasks
          </p>
          <p className="mt-2 text-3xl font-semibold tabular-nums text-slate-900">
            {activeTasks.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Open or in repair queue
          </p>
        </div>

        <div className="rounded-xl bg-white shadow-sm p-4 shadow-sm">
          <p className="text-sm font-medium text-slate-600">
            Awaiting Verification
          </p>
          <p className="mt-2 text-3xl font-semibold tabular-nums text-slate-900">
            {pendingVerificationCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Requires supervisor sign-off
          </p>
        </div>

        <div className="rounded-xl bg-white shadow-sm p-4 shadow-sm">
          <p className="text-sm font-medium text-slate-600">
            Machines Flagged
          </p>
          <p className="mt-2 text-3xl font-semibold tabular-nums text-amber-700">
            {attentionMachines.length}/{machines.length}
          </p>
          
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Prototype Priority Queue */}
        <section className="space-y-3 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Attention Queue · Prototype Priority Score
              </h2>
              <p className="text-xs text-slate-500">
                Ranked by transparent triage rules (Severity, Recurrence,
                Carryover, Line Criticality) — not failure prediction.
              </p>
            </div>
            <Link
              href="/machines"
              className="text-xs font-semibold text-sky-700 hover:underline"
            >
              All Machines →
            </Link>
          </div>

          <div className="space-y-3">
            {rankedMachines.map(({ machine, breakdown, openCount }) => {
              const isExpanded = expandedMachineId === machine.id;
              return (
                <div
                  key={machine.id}
                  className="rounded-xl bg-white shadow-sm p-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/machines/${machine.id}`}
                          className="font-mono text-sm font-bold text-slate-900 hover:text-amber-700 hover:underline"
                        >
                          {machine.id}
                        </Link>
                        <MachineStatusBadge status={machine.status} />
                        {openCount > 0 && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-900">
                            {openCount} open incident{openCount > 1 ? "s" : ""}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-sm font-medium text-slate-700">
                        {machine.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {machine.bay} · {machine.line} · Criticality:{" "}
                        {machine.criticality}
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-1.5">
                      <div className="w-28 text-right">
                      <span className="text-xs font-medium text-slate-700">{breakdown.totalScore} · {breakdown.tier}</span>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label={`Priority score ${breakdown.totalScore} of 100`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={breakdown.totalScore}>
                        <div className={`h-full rounded-full ${breakdown.tier === "Low" ? "bg-emerald-500" : "bg-amber-500"}`} style={{ width: `${breakdown.totalScore}%` }} />
                      </div>
                    </div>
                      <button
                        type="button"
                        onClick={() => setExpandedMachineId(isExpanded ? null : machine.id)}
                        aria-label={isExpanded ? "Hide priority factors" : "Explain priority factors"}
                        title="Priority score uses transparent triage rules, not failure prediction"
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-xs font-medium text-slate-700 hover:bg-slate-200"
                      >i</button>
                    </div>
                  </div>

                  {/* Simulated Sensor Strip */}
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 rounded border border-slate-100 bg-slate-50 px-3 py-1.5 text-xs text-slate-600">
                    <span className="tabular-nums">
                      Vib: {machine.simulatedReadings.vibrationMmS} mm/s
                    </span>
                    <span className="tabular-nums">
                      Temp: {machine.simulatedReadings.temperatureC} °C
                    </span>
                    <span className="tabular-nums">
                      Load: {machine.simulatedReadings.spindleLoadPct}%
                    </span>
                  </div>

                  {isExpanded && (
                    <div className="mt-3">
                      <PriorityScoreCard breakdown={breakdown} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Right Column: Open Incidents + Recent Timeline */}
        <section className="space-y-8 lg:col-span-5">
          {/* Open Incidents Snapshot */}
          <div className="rounded-xl bg-white shadow-sm p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Active Shift Incidents
              </h2>
              <Link
                href="/tasks"
                className="text-xs font-semibold text-sky-700 hover:underline"
              >
                Review in Tasks →
              </Link>
            </div>

            {openIncidents.length === 0 ? (
              <p className="mt-3 rounded border border-dashed border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-500">
                All simulated shift incidents are currently verified and closed.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {openIncidents.map((inc) => (
                  <div
                    key={inc.id}
                    className="rounded-md border border-slate-200 bg-slate-50 p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-bold text-slate-800">
                          {inc.id}
                        </span>
                        <Link
                          href={`/machines/${inc.machineId}`}
                          className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-800 hover:bg-slate-300"
                        >
                          {inc.machineId}
                        </Link>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <SeverityBadge severity={inc.severity} />
                        <TaskOrIncidentStatusBadge status={inc.status} />
                      </div>
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-slate-900">
                      {inc.title}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      {inc.shift} · {inc.reportedBy}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Shift Handoff Timeline */}
          <div className="rounded-xl bg-white shadow-sm p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Recent Timeline Activity
              </h2>
              <Link
                href="/timeline"
                className="text-xs font-semibold text-sky-700 hover:underline"
              >
                Full Timeline →
              </Link>
            </div>

            <div className="mt-3 space-y-3">
              {recentEvents.map((evt) => (
                <div
                  key={evt.id}
                  className="border-l-2 border-slate-300 pl-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <TimelineEventBadge type={evt.type} />
                    <span className="text-[11px] text-slate-500">
                      {evt.timestamp}
                    </span>
                  </div>
                  <p className="mt-1 font-semibold text-slate-900">
                    <Link
                      href={`/machines/${evt.machineId}`}
                      className="font-mono text-sky-800 hover:underline"
                    >
                      {evt.machineId}
                    </Link>{" "}
                    · {evt.title}
                  </p>
                  <p className="mt-0.5 text-slate-600">
                    {evt.actorName} ({evt.actorRole}) · {evt.shift}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
