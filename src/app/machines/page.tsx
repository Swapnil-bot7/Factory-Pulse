"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useFactoryPulse } from "@/context/FactoryPulseContext";
import { computePrototypePriorityScore } from "@/lib/priority";
import {
  MachineStatusBadge,
  PriorityTierBadge,
  SimulatedBadge,
} from "@/components/StatusBadges";
import { MachineStatus } from "@/types/factory";

export default function MachinesListPage() {
  const { machines, incidents, tasks } = useFactoryPulse();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | MachineStatus>("ALL");

  const filtered = useMemo(() => {
    return machines
      .filter((m) => {
        if (statusFilter !== "ALL" && m.status !== statusFilter) return false;
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
          m.id.toLowerCase().includes(q) ||
          m.name.toLowerCase().includes(q) ||
          m.bay.toLowerCase().includes(q) ||
          m.line.toLowerCase().includes(q)
        );
      })
      .map((machine) => ({
        machine,
        breakdown: computePrototypePriorityScore(machine, incidents, tasks),
        incidentCount: incidents.filter((i) => i.machineId === machine.id)
          .length,
        openIncidentCount: incidents.filter(
          (i) => i.machineId === machine.id && i.status !== "Verified & Closed"
        ).length,
      }));
  }, [machines, incidents, tasks, search, statusFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Shop-Floor Machines
            </h1>
            <SimulatedBadge label="Simulated Fleet" />
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Select any asset to inspect simulated readings, prior shift
            incidents, and its verified resolution timeline.
          </p>
        </div>

        <Link
          href="/report"
          className="rounded-md bg-amber-500 px-3.5 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400"
        >
          + Report Shift Incident
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-3 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search machine ID, line, or bay (e.g. CNC-04)..."
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none sm:max-w-sm"
        />
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              "ALL",
              "Attention Needed",
              "Under Maintenance",
              "Operational",
            ] as const
          ).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === st
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {st === "ALL" ? "All Statuses" : st}
            </button>
          ))}
        </div>
      </div>

      {/* Machine Cards Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map(
          ({ machine, breakdown, incidentCount, openIncidentCount }) => (
            <div
              key={machine.id}
              className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-4 shadow-xs transition-colors hover:border-slate-300"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-base font-bold text-slate-900">
                        {machine.id}
                      </span>
                      <MachineStatusBadge status={machine.status} />
                    </div>
                    <h2 className="mt-1 text-sm font-semibold text-slate-800">
                      {machine.name}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {machine.model} · {machine.bay} · {machine.line}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      Prototype Priority
                    </span>
                    <PriorityTierBadge breakdown={breakdown} />
                  </div>
                </div>

                {/* Simulated Metrics */}
                <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <SimulatedBadge label="Simulated Readings" />
                    <span className="text-[11px] text-slate-500">
                      {machine.simulatedReadings.lastUpdatedLabel}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded bg-white p-2 border border-slate-200">
                      <p className="text-[11px] text-slate-500">Vibration</p>
                      <p className="font-mono text-sm font-bold tabular-nums text-slate-900">
                        {machine.simulatedReadings.vibrationMmS} mm/s
                      </p>
                      <p className="text-[10px] text-slate-400">
                        Base {machine.baselineVibrationMmS}
                      </p>
                    </div>
                    <div className="rounded bg-white p-2 border border-slate-200">
                      <p className="text-[11px] text-slate-500">Temp</p>
                      <p className="font-mono text-sm font-bold tabular-nums text-slate-900">
                        {machine.simulatedReadings.temperatureC} °C
                      </p>
                      <p className="text-[10px] text-slate-400">Simulated</p>
                    </div>
                    <div className="rounded bg-white p-2 border border-slate-200">
                      <p className="text-[11px] text-slate-500">Load</p>
                      <p className="font-mono text-sm font-bold tabular-nums text-slate-900">
                        {machine.simulatedReadings.spindleLoadPct}%
                      </p>
                      <p className="text-[10px] text-slate-400">Simulated</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <div className="text-xs text-slate-600">
                  <span className="font-semibold text-slate-800">
                    {incidentCount}
                  </span>{" "}
                  logged incident{incidentCount === 1 ? "" : "s"} (
                  <span
                    className={
                      openIncidentCount > 0
                        ? "font-semibold text-amber-700"
                        : "text-slate-600"
                    }
                  >
                    {openIncidentCount} open
                  </span>
                  )
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/report?machine=${machine.id}`}
                    className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Report Issue
                  </Link>
                  <Link
                    href={`/machines/${machine.id}`}
                    className="rounded bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Machine Details →
                  </Link>
                </div>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}
